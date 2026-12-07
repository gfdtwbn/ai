import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_MODEL_ID, getModelById } from '../config/models';
import { ApiServiceError, sendMessageToAsyntai } from '../services/apiService';
import type {
  AppSettings,
  AttachmentFile,
  ChatMessage,
  Conversation,
  FeedbackType,
  MemoryItem,
  TempMailData,
} from '../types/chat';
import { generateConversationTitle } from '../utils/dateGroups';
import { buildApiMessageWithAttachments } from '../utils/fileReader';
import {
  buildContextualChatPrompt,
  extractMemoryCandidate,
} from '../utils/memoryPrompt';
import { selectSmartModelForQuery } from '../utils/smartRouter';
import {
  loadActiveConversationId,
  loadConversations,
  saveActiveConversationId,
  saveConversations,
} from '../utils/storage';

interface UseConversationsOptions {
  settings: AppSettings;
  memories: MemoryItem[];
  onAutoSaveMemory: (content: string) => void;
}

export interface ActiveRouteState {
  modelId: string;
  routedFromAuto: boolean;
  reason?: string;
}

export function useConversations({
  settings,
  memories,
  onAutoSaveMemory,
}: UseConversationsOptions) {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const savedId = loadActiveConversationId();
    const list = loadConversations();
    if (savedId && list.some((c) => c.id === savedId)) {
      return savedId;
    }
    return null;
  });
  const [generatingConversationId, setGeneratingConversationId] = useState<string | null>(null);
  const [activeRouteState, setActiveRouteState] = useState<ActiveRouteState | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const toolOptionRef = useRef<string>('');
  const settingsRef = useRef(settings);
  const memoriesRef = useRef(memories);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    memoriesRef.current = memories;
  }, [memories]);

  const setActiveToolOption = useCallback((opt: string) => {
    toolOptionRef.current = opt;
  }, []);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveActiveConversationId(activeConversationId);
  }, [activeConversationId]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  const isGenerating = generatingConversationId !== null;
  const isActiveGenerating =
    activeConversationId !== null && generatingConversationId === activeConversationId;

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setGeneratingConversationId(null);
    setActiveRouteState(null);
  }, []);

  const createNewChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setGeneratingConversationId(null);
      setActiveRouteState(null);
    }
    setActiveConversationId(null);
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
  }, []);

  const renameConversation = useCallback((id: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, title: trimmed } : conv))
    );
  }, []);

  const setConversationModel = useCallback((id: string, modelId: string) => {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, modelId } : conv))
    );
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      if (generatingConversationId === id && abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setGeneratingConversationId(null);
        setActiveRouteState(null);
      }
      setConversations((prev) => prev.filter((conv) => conv.id !== id));
      setActiveConversationId((prevId) => (prevId === id ? null : prevId));
    },
    [generatingConversationId]
  );

  const clearAllConversations = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setGeneratingConversationId(null);
      setActiveRouteState(null);
    }
    setConversations([]);
    setActiveConversationId(null);
  }, []);

  const setMessageFeedback = useCallback(
    (conversationId: string, messageId: string, feedback: FeedbackType) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            messages: conv.messages.map((msg) =>
              msg.id === messageId
                ? { ...msg, feedback: msg.feedback === feedback ? null : feedback }
                : msg
            ),
          };
        })
      );
    },
    []
  );

  const markMessageMemorySaved = useCallback(
    (conversationId: string, messageId: string) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            messages: conv.messages.map((msg) =>
              msg.id === messageId ? { ...msg, memorySaved: true } : msg
            ),
          };
        })
      );
    },
    []
  );

  const updateMessageTempMail = useCallback(
    (conversationId: string, messageId: string, tempMail: TempMailData) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            messages: conv.messages.map((msg) =>
              msg.id === messageId ? { ...msg, tempMail } : msg
            ),
          };
        })
      );
    },
    []
  );

  const executeAssistantRequest = useCallback(
    async (
      conversationId: string,
      baseRequestText: string,
      selectedModelId: string,
      imageRatio: string,
      recentMessages: ChatMessage[],
      attachments: AttachmentFile[] = [],
      replaceMessageId?: string
    ) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setGeneratingConversationId(conversationId);

      let effectiveModelId = selectedModelId;
      let effectiveRequestText = baseRequestText;
      let effectiveToolOption = toolOptionRef.current;
      let effectiveRatio = imageRatio;
      let routedFromAuto = false;
      let routeReason: string | undefined;

      if (selectedModelId === 'auto') {
        const decision = selectSmartModelForQuery(baseRequestText, attachments);
        effectiveModelId = decision.modelId;
        if (typeof decision.rewrittenPrompt === 'string') {
          effectiveRequestText = decision.rewrittenPrompt;
        }
        if (decision.toolOption) {
          effectiveToolOption = decision.toolOption;
        }
        if (decision.imageRatio) {
          effectiveRatio = decision.imageRatio;
        }
        routedFromAuto = true;
        routeReason = decision.reason;
      }

      setActiveRouteState({
        modelId: effectiveModelId,
        routedFromAuto,
        reason: routeReason,
      });

      const modelDef = getModelById(effectiveModelId);
      const outgoingPrompt =
        modelDef.kind === 'chat'
          ? buildContextualChatPrompt({
              prompt: effectiveRequestText,
              settings: settingsRef.current,
              memories: memoriesRef.current,
              recentMessages,
            })
          : effectiveRequestText;

      try {
        const apiResponse = await sendMessageToAsyntai(
          outgoingPrompt,
          effectiveModelId,
          controller.signal,
          effectiveRatio,
          effectiveToolOption
        );
        const assistantMessage: ChatMessage = {
          id: replaceMessageId ?? crypto.randomUUID(),
          role: 'assistant',
          content: apiResponse.data.reply,
          createdAt: apiResponse.timestamp || new Date().toISOString(),
          modelId: apiResponse.model || effectiveModelId,
          upstreamModel: apiResponse.upstreamModel,
          routedFromAuto,
          routeReason,
          images: apiResponse.data.images,
          audio: apiResponse.data.audio,
          tempMail: apiResponse.data.tempMail,
          imageRatio: apiResponse.ratio,
          feedback: null,
          isError: false,
          requestText: baseRequestText,
        };

        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== conversationId) return conv;
            const nowIso = new Date().toISOString();
            const exists = replaceMessageId
              ? conv.messages.some((m) => m.id === replaceMessageId)
              : false;
            const nextMessages = exists
              ? conv.messages.map((m) => (m.id === replaceMessageId ? assistantMessage : m))
              : [...conv.messages, assistantMessage];

            return {
              ...conv,
              updatedAt: nowIso,
              messages: nextMessages,
            };
          })
        );
      } catch (err) {
        if (err instanceof ApiServiceError && err.code === 'ABORTED') {
          return;
        }

        const errorText =
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while contacting the AI model.';

        const errorMessage: ChatMessage = {
          id: replaceMessageId ?? crypto.randomUUID(),
          role: 'assistant',
          content: '',
          createdAt: new Date().toISOString(),
          modelId: effectiveModelId,
          routedFromAuto,
          routeReason,
          isError: true,
          errorMessage: errorText,
          requestText: baseRequestText,
        };

        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== conversationId) return conv;
            const nowIso = new Date().toISOString();
            const exists = replaceMessageId
              ? conv.messages.some((m) => m.id === replaceMessageId)
              : false;
            const nextMessages = exists
              ? conv.messages.map((m) => (m.id === replaceMessageId ? errorMessage : m))
              : [...conv.messages, errorMessage];

            return {
              ...conv,
              updatedAt: nowIso,
              messages: nextMessages,
            };
          })
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setGeneratingConversationId(null);
          setActiveRouteState(null);
        }
      }
    },
    []
  );

  const sendMessage = useCallback(
    async (
      rawPrompt: string,
      attachments: AttachmentFile[] = [],
      overrideModelId?: string,
      overrideRatio?: string
    ) => {
      const trimmedPrompt = rawPrompt.trim();
      const modelId =
        overrideModelId ||
        activeConversation?.modelId ||
        settingsRef.current.selectedModelId ||
        DEFAULT_MODEL_ID;
      const allowEmpty =
        modelId === 'tool-tempmail' ||
        modelId === 'tool-calendar' ||
        modelId === 'tool-crypto' ||
        modelId === 'tool-passgen' ||
        modelId === 'tool-quote';

      if (!trimmedPrompt && attachments.length === 0 && !allowEmpty) return;

      const ratio = overrideRatio || settingsRef.current.selectedImageRatio || '1:1';
      const apiText = buildApiMessageWithAttachments(trimmedPrompt, attachments);
      const zeroPromptLabels: Record<string, string> = {
        'tool-tempmail': 'Generate temporary email',
        'tool-calendar': 'Indian Calendar 2026',
        'tool-crypto': 'Top crypto prices',
        'tool-passgen': 'Generate password & UUID',
        'tool-quote': 'Random quote',
      };
      const displayContent =
        trimmedPrompt ||
        (attachments.length > 0
          ? `Attached ${attachments.length} file(s)`
          : zeroPromptLabels[modelId] || 'Run tool');
      const nowIso = new Date().toISOString();

      let autoSavedMemory = false;
      const modelDef = getModelById(modelId);
      const allowsMemorySave =
        modelDef.kind === 'chat' ||
        (modelId === 'auto' &&
          selectSmartModelForQuery(trimmedPrompt, attachments).modelId &&
          getModelById(selectSmartModelForQuery(trimmedPrompt, attachments).modelId).kind ===
            'chat');

      if (allowsMemorySave && settingsRef.current.memoryEnabled && trimmedPrompt) {
        const candidate = extractMemoryCandidate(trimmedPrompt);
        if (candidate) {
          onAutoSaveMemory(candidate);
          autoSavedMemory = true;
        }
      }

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: displayContent,
        createdAt: nowIso,
        attachments: attachments.length > 0 ? attachments : undefined,
        requestText: apiText,
        memorySaved: autoSavedMemory,
      };

      const priorMessages = activeConversation?.messages ?? [];
      let targetId = activeConversationId;

      if (!targetId) {
        targetId = crypto.randomUUID();
        const newConversation: Conversation = {
          id: targetId,
          title: generateConversationTitle(trimmedPrompt || attachments[0]?.name || 'New chat'),
          modelId,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [userMessage],
        };
        setConversations((prev) => [newConversation, ...prev]);
        setActiveConversationId(targetId);
      } else {
        const convId = targetId;
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== convId) return conv;
            const updatedTitle =
              conv.messages.length === 0
                ? generateConversationTitle(trimmedPrompt || attachments[0]?.name || conv.title)
                : conv.title;
            return {
              ...conv,
              title: updatedTitle,
              modelId,
              updatedAt: nowIso,
              messages: [...conv.messages, userMessage],
            };
          })
        );
      }

      await executeAssistantRequest(
        targetId,
        apiText,
        modelId,
        ratio,
        priorMessages,
        attachments
      );
    },
    [
      activeConversation?.messages,
      activeConversation?.modelId,
      activeConversationId,
      executeAssistantRequest,
      onAutoSaveMemory,
    ]
  );

  const regenerateMessage = useCallback(
    async (
      conversationId: string,
      assistantMessageId: string,
      overrideModelId?: string,
      overrideRatio?: string
    ) => {
      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv) return;

      const msgIndex = conv.messages.findIndex((m) => m.id === assistantMessageId);
      if (msgIndex === -1) return;

      const targetMsg = conv.messages[msgIndex];
      let requestText = targetMsg.requestText;

      if (!requestText) {
        for (let i = msgIndex - 1; i >= 0; i -= 1) {
          if (conv.messages[i].role === 'user') {
            requestText = conv.messages[i].requestText || conv.messages[i].content;
            break;
          }
        }
      }

      if (!requestText) return;

      const modelId =
        overrideModelId ||
        conv.modelId ||
        targetMsg.modelId ||
        settingsRef.current.selectedModelId ||
        DEFAULT_MODEL_ID;
      const ratio =
        overrideRatio ||
        targetMsg.imageRatio ||
        settingsRef.current.selectedImageRatio ||
        '1:1';

      const priorMessages = conv.messages.slice(0, Math.max(0, msgIndex - 1));

      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                messages: c.messages.filter((m) => m.id !== assistantMessageId),
              }
            : c
        )
      );

      await executeAssistantRequest(
        conversationId,
        requestText,
        modelId,
        ratio,
        priorMessages
      );
    },
    [conversations, executeAssistantRequest]
  );

  return {
    conversations,
    activeConversation,
    activeConversationId,
    isGenerating,
    isActiveGenerating,
    generatingConversationId,
    activeRouteState,
    createNewChat,
    selectConversation,
    renameConversation,
    setConversationModel,
    deleteConversation,
    clearAllConversations,
    setMessageFeedback,
    markMessageMemorySaved,
    updateMessageTempMail,
    sendMessage,
    regenerateMessage,
    stopGeneration,
    setActiveToolOption,
  };
}
