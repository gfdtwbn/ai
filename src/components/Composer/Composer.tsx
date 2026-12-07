import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, FileText, Loader2, Paperclip, Sparkles, Square, X } from 'lucide-react';
import { getModelById, IMAGE_RATIOS } from '../../config/models';
import { useApp } from '../../context/AppContext';
import type { AttachmentFile } from '../../types/chat';
import { formatFileSize, parseAttachment } from '../../utils/fileReader';
import { selectSmartModelForQuery } from '../../utils/smartRouter';
import { ModelSelector } from './ModelSelector';

interface ComposerProps {
  onSend: (text: string, attachments: AttachmentFile[]) => Promise<void>;
  onStop: () => void;
  isGenerating: boolean;
  focusTrigger?: number;
}

export function Composer({
  onSend,
  onStop,
  isGenerating,
  focusTrigger = 0,
}: ComposerProps) {
  const {
    settings,
    updateSettings,
    composerDraft,
    setComposerDraft,
    currentModelId,
    toolOption,
    setToolOption,
  } = useApp();
  const activeModel = getModelById(currentModelId);
  const allowZeroInput =
    activeModel.id === 'tool-tempmail' ||
    activeModel.id === 'tool-calendar' ||
    activeModel.id === 'tool-crypto' ||
    activeModel.id === 'tool-passgen' ||
    activeModel.id === 'tool-quote';
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const liveAutoPreview = useMemo(() => {
    if (activeModel.id !== 'auto') return null;
    if (composerDraft.trim().length < 2 && attachments.length === 0) return null;
    const decision = selectSmartModelForQuery(composerDraft, attachments);
    return {
      target: getModelById(decision.modelId),
      reason: decision.reason,
    };
  }, [activeModel.id, attachments, composerDraft]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [composerDraft]);

  useEffect(() => {
    if (focusTrigger > 0) {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }
  }, [focusTrigger]);

  const canSend =
    !isGenerating &&
    (allowZeroInput || composerDraft.trim().length > 0 || attachments.length > 0);

  const handleSubmit = async () => {
    if (!canSend) return;
    const textToSend = composerDraft;
    const filesToSend = attachments;
    setComposerDraft('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await onSend(textToSend, filesToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      if (settings.enterToSend) {
        if (!e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault();
          void handleSubmit();
        }
      } else if ((e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
        e.preventDefault();
        void handleSubmit();
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const parsed = await Promise.all(files.map(parseAttachment));
    setAttachments((prev) => [...prev, ...parsed]);
    e.target.value = '';
    textareaRef.current?.focus();
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-6 pb-3 sm:pb-5 pt-2">
      <div className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus-within:border-[var(--border-strong)] shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.25)] transition-all">
        {/* Attached files preview */}
        <AnimatePresence>
          {attachments.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-2 px-4 pt-3.5 pb-1 overflow-hidden"
            >
              {attachments.map((file) => (
                <motion.div
                  key={file.id}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-2 max-w-[220px] px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span className="truncate">{file.name}</span>
                  <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                    {formatFileSize(file.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(file.id)}
                    className="p-0.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expanding Textarea */}
        <div className="px-4 pt-3.5 pb-1">
          <textarea
            ref={textareaRef}
            rows={1}
            value={composerDraft}
            onChange={(e) => setComposerDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              activeModel.placeholder
                ? activeModel.placeholder
                : activeModel.kind === 'image'
                  ? `Describe the image for ${activeModel.shortName}...`
                  : 'Message Heart AI...'
            }
            aria-label="Message input"
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none max-h-[200px]"
          />
        </div>

        {/* Bottom Controls */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
              title="Attach files"
              aria-label="Attach files"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline text-[11px] text-[var(--text-tertiary)]">
              {settings.enterToSend
                ? 'Enter to send · Shift + Enter for new line'
                : 'Ctrl/Cmd + Enter to send · Enter for new line'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {isGenerating && (
              <span className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] pr-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                <span className="hidden sm:inline">Thinking</span>
              </span>
            )}

            {activeModel.toolOptions && activeModel.toolOptions.length > 0 && (
              <select
                value={toolOption || activeModel.defaultToolOption || ''}
                disabled={isGenerating}
                onChange={(e) => setToolOption(e.target.value)}
                aria-label={`${activeModel.shortName} option`}
                className="px-2 py-1 rounded-xl text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none cursor-pointer disabled:opacity-50 max-w-[115px]"
              >
                {activeModel.toolOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            {activeModel.kind === 'image' && activeModel.supportsRatio && (
              <select
                value={settings.selectedImageRatio}
                disabled={isGenerating}
                onChange={(e) =>
                  updateSettings({ selectedImageRatio: e.target.value })
                }
                aria-label="Image aspect ratio"
                title="Aspect ratio"
                className="px-2 py-1 rounded-xl text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none cursor-pointer disabled:opacity-50"
              >
                {IMAGE_RATIOS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}

            <ModelSelector disabled={isGenerating} placement="up" />

            {isGenerating ? (
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                onClick={onStop}
                className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--text-primary)] text-[var(--bg-primary)] hover:opacity-90 transition-opacity"
                title="Stop generating"
                aria-label="Stop generating"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileHover={canSend ? { scale: 1.04 } : undefined}
                whileTap={canSend ? { scale: 0.94 } : undefined}
                onClick={() => void handleSubmit()}
                disabled={!canSend}
                className={`flex items-center justify-center w-9 h-9 rounded-xl transition-all ${
                  canSend
                    ? 'bg-[var(--accent)] text-[#FAF9F6] hover:bg-[var(--accent-hover)] shadow-sm cursor-pointer'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)] cursor-not-allowed'
                }`}
                title="Send message"
                aria-label="Send message"
              >
                <ArrowUp className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-[var(--text-tertiary)] mt-2 px-2 flex items-center justify-center gap-1.5 flex-wrap">
        {liveAutoPreview ? (
          <span
            className="inline-flex items-center gap-1 text-[var(--text-secondary)]"
            title={liveAutoPreview.reason}
          >
            <Sparkles className="w-3 h-3 text-[var(--accent)]" />
            <span>
              Auto will route to <strong>{liveAutoPreview.target.shortName}</strong>
            </span>
          </span>
        ) : activeModel.id === 'auto' ? (
          <span>
            Auto picks the best chat model, image generator, or tool for your prompt.
          </span>
        ) : activeModel.kind === 'chat' &&
          (settings.memoryEnabled ||
            settings.preferencesEnabled ||
            settings.conversationContextEnabled) ? (
          <span>
            Profile preferences, local memory &amp; chat context are active for chat models.
          </span>
        ) : (
          <span>Heart AI sends each request through your local Node.js API proxy.</span>
        )}
      </p>
    </div>
  );
}
