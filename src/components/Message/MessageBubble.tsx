import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookmarkPlus,
  Brain,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  RefreshCw,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { getModelById } from '../../config/models';
import { useApp } from '../../context/AppContext';
import type { ChatMessage } from '../../types/chat';
import { extractCodeArtifacts } from '../../utils/codeArtifactExtractor';
import { formatMessageTime } from '../../utils/dateGroups';
import { formatFileSize } from '../../utils/fileReader';
import { HeartAiLogo } from '../Icons/HeartAiLogo';
import { ArtifactPreviewModal } from './ArtifactPreviewModal';
import { FileArtifactsBar } from './FileArtifactsBar';
import { MarkdownRenderer } from './MarkdownRenderer';
import { TempMailCard } from './TempMailCard';

interface MessageBubbleProps {
  message: ChatMessage;
  conversationId: string;
  isGenerating: boolean;
}

export function MessageBubble({
  message,
  conversationId,
  isGenerating,
}: MessageBubbleProps) {
  const {
    regenerateMessage,
    setMessageFeedback,
    saveMessageToMemory,
    settings,
    currentModelId,
  } = useApp();
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFileId, setPreviewFileId] = useState<string | undefined>(undefined);
  const modelMeta = getModelById(message.modelId);
  const artifacts = useMemo(() => {
    if (message.role !== 'assistant' || message.isError || !message.content) {
      return null;
    }
    return extractCodeArtifacts(message.content, message.requestText || '');
  }, [message.content, message.isError, message.requestText, message.role]);

  const fontSizeClass =
    settings.fontSize === 'small'
      ? 'text-[14px]'
      : settings.fontSize === 'large'
        ? 'text-[16.5px]'
        : 'text-[15px]';

  const handleCopyResponse = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="group flex flex-col items-end"
      >
        <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl rounded-tr-sm bg-[var(--bg-user-bubble)] border border-[var(--border-subtle)] px-4 py-3 text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {message.attachments.map((file) => (
                <div
                  key={file.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="max-w-[160px] truncate">{file.name}</span>
                  <span className="text-[10px] opacity-70">
                    {formatFileSize(file.size)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className={`${fontSizeClass} leading-relaxed whitespace-pre-wrap break-words`}>
            {message.content}
          </p>
        </div>

        <div className="mt-1.5 px-1 flex items-center gap-2">
          {message.memorySaved ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)]">
              <Brain className="w-3 h-3" />
              <span>Saved to memory</span>
            </span>
          ) : (
            settings.memoryEnabled &&
            message.content.trim().length > 3 && (
              <button
                type="button"
                onClick={() =>
                  saveMessageToMemory(conversationId, message.id, message.content)
                }
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 text-[11px] text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-all"
                title="Save to Memory"
              >
                <BookmarkPlus className="w-3 h-3" />
                <span>Remember</span>
              </button>
            )
          )}
          <span className="text-[11px] text-[var(--text-tertiary)]">
            {formatMessageTime(message.createdAt)}
          </span>
        </div>
      </motion.div>
    );
  }

  // Assistant Message
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group flex items-start gap-3.5"
    >
      <div className="mt-0.5 shrink-0">
        <HeartAiLogo size={24} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-medium text-[var(--text-primary)]">
            {modelMeta.shortName}
          </span>
          {message.routedFromAuto && (
            <span
              className="px-1.5 py-0.2 rounded-md text-[10px] font-medium bg-[var(--accent-soft)] text-[var(--accent)]"
              title={message.routeReason || 'Automatically selected by Auto Router'}
            >
              Auto
            </span>
          )}
          <span className="text-[11px] text-[var(--text-tertiary)]">
            {formatMessageTime(message.createdAt)}
          </span>
        </div>

        {message.isError ? (
          <div className="rounded-xl border border-red-300/70 dark:border-red-500/30 bg-red-50/70 dark:bg-red-950/25 px-4 py-3 text-sm">
            <div className="flex items-start gap-2.5 text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium">Could not get a response</p>
                <p className="text-xs opacity-90 mt-0.5">
                  {message.errorMessage || 'An error occurred while communicating with Heart AI.'}
                </p>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() =>
                    void regenerateMessage(conversationId, message.id, currentModelId)
                  }
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry request</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {message.content && (
              <div className={fontSizeClass}>
                <MarkdownRenderer content={message.content} />
              </div>
            )}

            {artifacts && (
              <>
                <FileArtifactsBar
                  artifacts={artifacts}
                  markdownContent={message.content}
                  onOpenPreview={(fileId) => {
                    setPreviewFileId(fileId);
                    setPreviewOpen(true);
                  }}
                />
                {artifacts.files.length > 0 && (
                  <ArtifactPreviewModal
                    open={previewOpen}
                    files={artifacts.files}
                    initialFileId={previewFileId}
                    onClose={() => setPreviewOpen(false)}
                  />
                )}
              </>
            )}

            {message.tempMail && (
              <TempMailCard
                conversationId={conversationId}
                messageId={message.id}
                data={message.tempMail}
              />
            )}

            {message.audio && (
              <div className="mt-3 max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                <audio controls className="w-full h-9" src={message.audio}>
                  Your browser does not support the audio element.
                </audio>
              </div>
            )}

            {message.images && message.images.length > 0 && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {message.images.map((imgSrc, idx) => (
                  <motion.div
                    key={`${message.id}-img-${idx}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="group/img relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm max-w-md"
                  >
                    <img
                      src={imgSrc}
                      alt={message.content || 'Generated AI artwork'}
                      loading="lazy"
                      className="w-full h-auto max-h-[460px] object-contain bg-[var(--bg-elevated)]/40"
                    />
                    <div className="flex items-center justify-between px-3 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
                      <span className="truncate">
                        {modelMeta.shortName}
                        {message.imageRatio ? ` · ${message.imageRatio}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={imgSrc}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                          title="Open full size"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </a>
                        <a
                          href={imgSrc}
                          download={`heartai-${modelMeta.id}-${idx + 1}.png`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                          title="Download image"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Response Actions */}
            <div className="mt-2.5 flex items-center gap-1 opacity-100 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => void handleCopyResponse()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                title="Copy response"
                aria-label="Copy response"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() =>
                  void regenerateMessage(conversationId, message.id, currentModelId)
                }
                className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors disabled:opacity-40"
                title={`Regenerate with ${getModelById(currentModelId).shortName}`}
                aria-label="Regenerate response"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMessageFeedback(conversationId, message.id, 'like')}
                className={`p-1.5 rounded-lg transition-colors ${
                  message.feedback === 'like'
                    ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
                title="Good response"
                aria-label="Like response"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMessageFeedback(conversationId, message.id, 'dislike')}
                className={`p-1.5 rounded-lg transition-colors ${
                  message.feedback === 'dislike'
                    ? 'text-red-600 dark:text-red-400 bg-red-500/10'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
                title="Needs improvement"
                aria-label="Dislike response"
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
