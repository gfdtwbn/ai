import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Image as ImageIcon,
  MessageSquare,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { AI_MODELS, getModelById, type AIModelKind } from '../../config/models';
import { useApp } from '../../context/AppContext';

interface ModelSelectorProps {
  disabled?: boolean;
  placement?: 'up' | 'down';
}

type SelectorTab = Exclude<AIModelKind, 'auto'>;

export function ModelSelector({
  disabled = false,
  placement = 'up',
}: ModelSelectorProps) {
  const { currentModelId, selectModel } = useApp();
  const activeModel = getModelById(currentModelId);
  const autoModel = AI_MODELS.find((m) => m.id === 'auto');

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SelectorTab>(
    activeModel.kind === 'auto' ? 'chat' : activeModel.kind
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(activeModel.kind === 'auto' ? 'chat' : activeModel.kind);
    }
  }, [open, activeModel.kind]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const tabs: { kind: SelectorTab; label: string; icon: typeof MessageSquare }[] = [
    { kind: 'chat', label: 'Chat', icon: MessageSquare },
    { kind: 'image', label: 'Images', icon: ImageIcon },
    { kind: 'tool', label: 'Tools', icon: Wrench },
  ];

  const visibleModels = AI_MODELS.filter((m) => m.kind === activeTab);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select AI model or tool (current: ${activeModel.name})`}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
          open
            ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {activeModel.kind === 'auto' && (
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
        )}
        {activeModel.kind === 'image' && (
          <ImageIcon className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
        )}
        {activeModel.kind === 'tool' && (
          <Wrench className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
        )}
        <span className="truncate max-w-[125px] sm:max-w-[160px]">
          {activeModel.shortName}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 opacity-75 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: placement === 'up' ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placement === 'up' ? 6 : -6, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            role="listbox"
            aria-label="Available models and tools"
            className={`absolute right-0 z-40 w-[305px] sm:w-[345px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl p-1.5 ${
              placement === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            {/* Pinned Auto Smart Router Option */}
            {autoModel && (
              <div className="pb-1.5 mb-1.5 border-b border-[var(--border-subtle)]">
                <button
                  type="button"
                  role="option"
                  aria-selected={activeModel.id === 'auto'}
                  onClick={() => {
                    selectModel('auto');
                    setOpen(false);
                  }}
                  className={`w-full flex items-start justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
                    activeModel.id === 'auto'
                      ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      <span className="text-[13px] font-medium truncate">
                        {autoModel.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-[var(--accent-soft)] text-[var(--accent)]">
                        {autoModel.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5 pl-5">
                      {autoModel.description}
                    </p>
                  </div>

                  <div className="w-4 h-4 mt-0.5 shrink-0 flex items-center justify-center">
                    {activeModel.id === 'auto' && (
                      <Check className="w-4 h-4 text-[var(--accent)]" />
                    )}
                  </div>
                </button>
              </div>
            )}

            {/* Category Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 mb-1 rounded-xl bg-[var(--bg-elevated)]/70">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.kind;
                const count = AI_MODELS.filter((m) => m.kind === tab.kind).length;
                return (
                  <button
                    key={tab.kind}
                    type="button"
                    onClick={() => setActiveTab(tab.kind)}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-all ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{tab.label}</span>
                    <span className="text-[10px] opacity-60">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="max-h-[300px] overflow-y-auto space-y-0.5 pr-0.5">
              {visibleModels.map((model) => {
                const isSelected = model.id === activeModel.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      selectModel(model.id);
                      setOpen(false);
                    }}
                    className={`w-full flex items-start justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-medium truncate">
                          {model.name}
                        </span>
                        {model.badge && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium ${
                              model.badge === 'Unlimited'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : model.kind === 'image'
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : model.kind === 'tool'
                                    ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                    : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                            }`}
                          >
                            {model.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                        {model.description}
                      </p>
                    </div>

                    <div className="w-4 h-4 mt-0.5 shrink-0 flex items-center justify-center">
                      {isSelected && <Check className="w-4 h-4 text-[var(--accent)]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
