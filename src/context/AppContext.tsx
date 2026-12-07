import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getModelById } from '../config/models';
import { useConversations } from '../hooks/useConversations';
import { useMemory } from '../hooks/useMemory';
import { useSettings } from '../hooks/useSettings';
import { loadSidebarCollapsed, saveSidebarCollapsed } from '../utils/storage';

export type SettingsTab = 'profile' | 'memory' | 'appearance' | 'connections';

type AppContextValue = ReturnType<typeof useConversations> &
  ReturnType<typeof useSettings> &
  ReturnType<typeof useMemory> & {
    sidebarCollapsed: boolean;
    toggleSidebar: () => void;
    mobileSidebarOpen: boolean;
    setMobileSidebarOpen: (open: boolean) => void;
    settingsOpen: boolean;
    setSettingsOpen: (open: boolean) => void;
    settingsTab: SettingsTab;
    setSettingsTab: (tab: SettingsTab) => void;
    openSettings: (tab?: SettingsTab) => void;
    composerDraft: string;
    setComposerDraft: (text: string) => void;
    currentModelId: string;
    selectModel: (modelId: string) => void;
    toolOption: string;
    setToolOption: (opt: string) => void;
    saveMessageToMemory: (conversationId: string, messageId: string, text: string) => void;
  };

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const settingsState = useSettings();
  const memoryState = useMemory();

  const handleAutoSaveMemory = useCallback(
    (fact: string) => {
      memoryState.addMemory(fact, 'chat');
    },
    [memoryState.addMemory]
  );

  const conversationsState = useConversations({
    settings: settingsState.settings,
    memories: memoryState.memories,
    onAutoSaveMemory: handleAutoSaveMemory,
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadSidebarCollapsed()
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('profile');
  const [composerDraft, setComposerDraft] = useState('');

  const currentModelId = getModelById(
    conversationsState.activeConversation?.modelId ||
      settingsState.settings.selectedModelId
  ).id;

  const activeModelDef = getModelById(currentModelId);
  const [toolOption, setToolOptionState] = useState<string>(
    activeModelDef.defaultToolOption || ''
  );

  useEffect(() => {
    const def = getModelById(currentModelId);
    const nextOpt = def.defaultToolOption || '';
    setToolOptionState(nextOpt);
    conversationsState.setActiveToolOption(nextOpt);
  }, [currentModelId, conversationsState.setActiveToolOption]);

  const setToolOption = (opt: string) => {
    setToolOptionState(opt);
    conversationsState.setActiveToolOption(opt);
  };

  const selectModel = (modelId: string) => {
    const valid = getModelById(modelId).id;
    settingsState.updateSettings({ selectedModelId: valid });
    if (conversationsState.activeConversationId) {
      conversationsState.setConversationModel(
        conversationsState.activeConversationId,
        valid
      );
    }
  };

  const openSettings = (tab: SettingsTab = 'profile') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const saveMessageToMemory = (
    conversationId: string,
    messageId: string,
    text: string
  ) => {
    memoryState.addMemory(text, 'chat');
    conversationsState.markMessageMemorySaved(conversationId, messageId);
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        ...conversationsState,
        ...settingsState,
        ...memoryState,
        sidebarCollapsed,
        toggleSidebar,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        settingsOpen,
        setSettingsOpen,
        settingsTab,
        setSettingsTab,
        openSettings,
        composerDraft,
        setComposerDraft,
        currentModelId,
        selectModel,
        toolOption,
        setToolOption,
        saveMessageToMemory,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
