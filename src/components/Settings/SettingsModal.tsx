import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Brain,
  Check,
  CheckCircle2,
  Loader2,
  Monitor,
  Moon,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { AI_MODELS, getModelById } from '../../config/models';
import { useApp, type SettingsTab } from '../../context/AppContext';
import { fetchApiStatus } from '../../services/apiService';
import type {
  ApiStatusResponse,
  ChatDensityOption,
  FontSizeOption,
  ThemeMode,
} from '../../types/chat';
import { HeartAiLogo } from '../Icons/HeartAiLogo';
import { ConfirmDialog } from '../Modals/ConfirmDialog';

const WORK_ROLE_OPTIONS = [
  '',
  'Software Engineer / Developer',
  'Product Manager',
  'Designer / Creative',
  'Student / Researcher',
  'Founder / Business Owner',
  'Writer / Content Creator',
  'Data / AI Engineer',
  'Other',
];

const PREFERENCE_PRESETS = [
  'Keep responses concise and direct.',
  'Include clean, working code examples.',
  'Explain complex topics step by step.',
  'Use simple language and bullet points.',
  'Reply in friendly Hinglish / Hindi when helpful.',
];

export function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    settingsTab,
    setSettingsTab,
    settings,
    updateSettings,
    conversations,
    clearAllConversations,
    currentModelId,
    memories,
    addMemory,
    updateMemory,
    deleteMemory,
    clearAllMemories,
  } = useApp();

  const [apiStatus, setApiStatus] = useState<ApiStatusResponse | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [confirmClearChatsOpen, setConfirmClearChatsOpen] = useState(false);
  const [confirmClearMemoriesOpen, setConfirmClearMemoriesOpen] = useState(false);

  const [newMemoryDraft, setNewMemoryDraft] = useState('');
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [editingMemoryText, setEditingMemoryText] = useState('');

  const checkStatus = async (probe: boolean) => {
    setCheckingStatus(true);
    setStatusError(null);
    try {
      const result = await fetchApiStatus(probe, currentModelId);
      setApiStatus(result);
    } catch {
      setStatusError('Could not reach the local backend proxy.');
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    if (settingsOpen && settingsTab === 'connections') {
      void checkStatus(false);
    }
  }, [settingsOpen, settingsTab, currentModelId]);

  const handleAddMemory = () => {
    if (!newMemoryDraft.trim()) return;
    addMemory(newMemoryDraft, 'manual');
    setNewMemoryDraft('');
  };

  const handleCommitEditMemory = (id: string) => {
    if (editingMemoryText.trim()) {
      updateMemory(id, editingMemoryText);
    }
    setEditingMemoryId(null);
    setEditingMemoryText('');
  };

  const appendPreferencePreset = (preset: string) => {
    const existing = settings.customPreferences.trim();
    if (existing.toLowerCase().includes(preset.toLowerCase())) return;
    updateSettings({
      customPreferences: existing ? `${existing}\n${preset}` : preset,
    });
  };

  const navTabs: { id: SettingsTab; label: string; icon: typeof User }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'memory', label: 'Memory', icon: Brain },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'connections', label: 'Connections', icon: Activity },
  ];

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  const fontSizeOptions: { value: FontSizeOption; label: string }[] = [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
  ];

  const densityOptions: { value: ChatDensityOption; label: string }[] = [
    { value: 'compact', label: 'Compact' },
    { value: 'comfortable', label: 'Comfortable' },
    { value: 'spacious', label: 'Spacious' },
  ];

  return (
    <>
      <AnimatePresence>
        {settingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setSettingsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-modal-title"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2.5">
                  <Sliders className="w-4 h-4 text-[var(--accent)]" />
                  <h2
                    id="settings-modal-title"
                    className="font-serif text-xl font-medium text-[var(--text-primary)]"
                  >
                    Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                  aria-label="Close settings"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Claude-style Tab Bar */}
              <div className="flex items-center gap-1 px-4 pt-3 pb-2 border-b border-[var(--border-subtle)] overflow-x-auto bg-[var(--bg-primary)]/40">
                {navTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = settingsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSettingsTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/60'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                      {tab.id === 'memory' && memories.length > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--accent-soft)] text-[var(--accent)]">
                          {memories.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
                {/* PROFILE & PREFERENCES TAB */}
                {settingsTab === 'profile' && (
                  <div className="space-y-5">
                    <section className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[var(--bg-primary)]/60 border border-[var(--border-subtle)]">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          Apply personal preferences
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Tailor chat responses using your profile name, role, and style instructions.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settings.preferencesEnabled}
                        onClick={() =>
                          updateSettings({
                            preferencesEnabled: !settings.preferencesEnabled,
                          })
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          settings.preferencesEnabled
                            ? 'bg-[var(--accent)]'
                            : 'bg-[var(--border-strong)]'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            settings.preferencesEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </section>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <section className="space-y-2">
                        <label
                          htmlFor="settings-username"
                          className="block text-xs font-medium text-[var(--text-secondary)]"
                        >
                          What should Heart AI call you?
                        </label>
                        <input
                          id="settings-username"
                          type="text"
                          value={settings.userName}
                          onChange={(e) => updateSettings({ userName: e.target.value })}
                          placeholder="Full name or nickname"
                          className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                      </section>

                      <section className="space-y-2">
                        <label
                          htmlFor="settings-workrole"
                          className="block text-xs font-medium text-[var(--text-secondary)]"
                        >
                          What best describes your work?
                        </label>
                        <select
                          id="settings-workrole"
                          value={settings.workRole}
                          onChange={(e) => updateSettings({ workRole: e.target.value })}
                          className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        >
                          <option value="">Select your work role...</option>
                          {WORK_ROLE_OPTIONS.filter(Boolean).map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </section>
                    </div>

                    <section className="space-y-2.5">
                      <label
                        htmlFor="settings-preferences"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        What personal preferences should Heart AI consider in responses?
                      </label>
                      <textarea
                        id="settings-preferences"
                        rows={4}
                        value={settings.customPreferences}
                        onChange={(e) =>
                          updateSettings({ customPreferences: e.target.value })
                        }
                        placeholder="e.g. Keep explanations concise, prefer TypeScript examples, reply in Hindi or English..."
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm leading-relaxed bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)] resize-y"
                      />

                      <div className="space-y-1.5">
                        <span className="text-[11px] text-[var(--text-tertiary)] flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[var(--accent)]" />
                          Quick suggestions
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {PREFERENCE_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => appendPreferencePreset(preset)}
                              className="px-2.5 py-1 rounded-lg text-[11px] bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                            >
                              + {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* MEMORY TAB */}
                {settingsTab === 'memory' && (
                  <div className="space-y-5">
                    <div className="space-y-2.5">
                      <section className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[var(--bg-primary)]/60 border border-[var(--border-subtle)]">
                        <div>
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            Memory
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            Remember facts and preferences across chats. Saying &ldquo;Remember that...&rdquo; saves automatically.
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={settings.memoryEnabled}
                          onClick={() =>
                            updateSettings({ memoryEnabled: !settings.memoryEnabled })
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                            settings.memoryEnabled
                              ? 'bg-[var(--accent)]'
                              : 'bg-[var(--border-strong)]'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              settings.memoryEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </section>

                      <section className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[var(--bg-primary)]/60 border border-[var(--border-subtle)]">
                        <div>
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            Conversation context
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            Include recent turns from the current conversation for multi-turn follow-ups.
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={settings.conversationContextEnabled}
                          onClick={() =>
                            updateSettings({
                              conversationContextEnabled:
                                !settings.conversationContextEnabled,
                            })
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                            settings.conversationContextEnabled
                              ? 'bg-[var(--accent)]'
                              : 'bg-[var(--border-strong)]'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              settings.conversationContextEnabled
                                ? 'translate-x-5'
                                : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </section>
                    </div>

                    {/* Add Memory Input */}
                    <section className="space-y-2">
                      <label
                        htmlFor="add-memory-input"
                        className="block text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)]"
                      >
                        Add a memory
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="add-memory-input"
                          type="text"
                          value={newMemoryDraft}
                          onChange={(e) => setNewMemoryDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddMemory();
                            }
                          }}
                          placeholder="e.g. I am building a SaaS website with React and Node.js"
                          className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                        <button
                          type="button"
                          onClick={handleAddMemory}
                          disabled={!newMemoryDraft.trim()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[#FAF9F6] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                      </div>
                    </section>

                    {/* Saved Memories List */}
                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
                          What Heart AI remembers ({memories.length})
                        </span>
                        {memories.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setConfirmClearMemoriesOpen(true)}
                            className="text-xs text-red-600 dark:text-red-400 hover:underline"
                          >
                            Clear all
                          </button>
                        )}
                      </div>

                      {memories.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[var(--border-strong)] px-4 py-6 text-center">
                          <Brain className="w-6 h-6 mx-auto mb-2 text-[var(--text-tertiary)]" />
                          <p className="text-sm text-[var(--text-secondary)]">
                            No saved memories yet.
                          </p>
                          <p className="text-xs text-[var(--text-tertiary)] mt-1">
                            Add facts above, click &ldquo;Remember&rdquo; on any message, or type &ldquo;Remember that...&rdquo; in chat.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                          {memories.map((item) => (
                            <div
                              key={item.id}
                              className="group flex items-start justify-between gap-3 p-3 rounded-xl bg-[var(--bg-primary)]/70 border border-[var(--border-subtle)]"
                            >
                              {editingMemoryId === item.id ? (
                                <div className="flex-1 flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={editingMemoryText}
                                    onChange={(e) => setEditingMemoryText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleCommitEditMemory(item.id);
                                      } else if (e.key === 'Escape') {
                                        setEditingMemoryId(null);
                                      }
                                    }}
                                    autoFocus
                                    className="flex-1 px-2.5 py-1 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleCommitEditMemory(item.id)}
                                    className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-[var(--bg-hover)]"
                                    aria-label="Save memory"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm text-[var(--text-primary)] leading-snug break-words">
                                      {item.content}
                                    </p>
                                    <span className="inline-block mt-1 text-[10px] text-[var(--text-tertiary)]">
                                      {item.source === 'chat' ? 'Saved from chat' : 'Added manually'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingMemoryId(item.id);
                                        setEditingMemoryText(item.content);
                                      }}
                                      className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                                      title="Edit memory"
                                      aria-label="Edit memory"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteMemory(item.id)}
                                      className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10"
                                      title="Delete memory"
                                      aria-label="Delete memory"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <p className="text-[11px] text-[var(--text-tertiary)] leading-relaxed">
                      Note: Because the upstream AI endpoints are stateless single-turn GET APIs, Heart AI stores your memories locally in this browser and attaches relevant memory, profile preferences, and recent turns into each chat prompt. Image and Utility tools receive your raw prompt/query directly.
                    </p>
                  </div>
                )}

                {/* APPEARANCE TAB */}
                {settingsTab === 'appearance' && (
                  <div className="space-y-5">
                    <section className="space-y-2.5">
                      <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
                        Appearance
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {themeOptions.map((opt) => {
                          const Icon = opt.icon;
                          const active = settings.theme === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateSettings({ theme: opt.value })}
                              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition-all ${
                                active
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <section className="space-y-2.5">
                        <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
                          Font Size
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {fontSizeOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateSettings({ fontSize: opt.value })}
                              className={`py-2 px-2 rounded-xl border text-xs font-medium transition-colors ${
                                settings.fontSize === opt.value
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </section>

                      <section className="space-y-2.5">
                        <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
                          Chat Density
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {densityOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateSettings({ chatDensity: opt.value })}
                              className={`py-2 px-2 rounded-xl border text-xs font-medium transition-colors ${
                                settings.chatDensity === opt.value
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </section>
                    </div>

                    <section className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[var(--bg-primary)]/60 border border-[var(--border-subtle)]">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          Press Enter to send
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          When disabled, use Ctrl/Cmd + Enter to send messages.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settings.enterToSend}
                        onClick={() =>
                          updateSettings({ enterToSend: !settings.enterToSend })
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          settings.enterToSend
                            ? 'bg-[var(--accent)]'
                            : 'bg-[var(--border-strong)]'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            settings.enterToSend ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </section>
                  </div>
                )}

                {/* CONNECTIONS & DATA TAB */}
                {settingsTab === 'connections' && (
                  <div className="space-y-5">
                    <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-[var(--accent)]" />
                          <h3 className="text-sm font-medium text-[var(--text-primary)]">
                            API Connection & Configuration
                          </h3>
                        </div>
                        <button
                          type="button"
                          disabled={checkingStatus}
                          onClick={() => void checkStatus(true)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50 transition-colors"
                        >
                          {checkingStatus ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          <span>Test Connection</span>
                        </button>
                      </div>

                      {statusError ? (
                        <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                          <XCircle className="w-4 h-4 shrink-0" />
                          <span>{statusError}</span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                            <span className="text-[var(--text-tertiary)] block mb-1">
                              Connection Status
                            </span>
                            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                              {apiStatus?.connection === 'connected' ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                  <span>
                                    Connected
                                    {typeof apiStatus.latencyMs === 'number'
                                      ? ` (${apiStatus.latencyMs} ms)`
                                      : ''}
                                  </span>
                                </>
                              ) : apiStatus?.connection === 'error' ? (
                                <>
                                  <XCircle className="w-3.5 h-3.5 text-red-500" />
                                  <span>{apiStatus.message || 'Connection error'}</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                                  <span>Proxy Ready (click Test Connection)</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                            <span className="text-[var(--text-tertiary)] block mb-1">
                              Configuration Status
                            </span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {apiStatus?.config.configured
                                ? `${apiStatus.config.method} via Server Proxy`
                                : 'Checking...'}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                            <span className="text-[var(--text-tertiary)] block mb-1">
                              Active Mode ({AI_MODELS.length} available)
                            </span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {getModelById(currentModelId).name}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                            <span className="text-[var(--text-tertiary)] block mb-1">
                              Local Storage History
                            </span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {conversations.length} conversation
                              {conversations.length === 1 ? '' : 's'} saved
                            </span>
                          </div>
                        </div>
                      )}
                    </section>

                    <section className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl border border-red-300/60 dark:border-red-500/30 bg-red-50/40 dark:bg-red-950/15">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          Clear all conversations
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Permanently remove your local chat history.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={conversations.length === 0}
                        onClick={() => setConfirmClearChatsOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear all</span>
                      </button>
                    </section>

                    <section className="pt-2 border-t border-[var(--border-subtle)] flex items-start gap-3">
                      <HeartAiLogo size={28} className="shrink-0 mt-0.5" />
                      <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        <p className="font-medium text-[var(--text-primary)] text-sm mb-0.5">
                          About Heart AI
                        </p>
                        <p>
                          Heart AI is an AI workspace powered by your configured endpoints
                          through a dedicated Node.js backend proxy, featuring editorial
                          typography, Markdown &amp; math rendering, local Memory &amp;
                          Profile Preferences, Image Generation, and Utility Tools.
                        </p>
                      </div>
                    </section>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={confirmClearChatsOpen}
        title="Clear all conversations?"
        description="This will permanently delete all saved conversations from this browser. This action cannot be undone."
        confirmLabel="Clear all"
        onConfirm={() => {
          clearAllConversations();
          setConfirmClearChatsOpen(false);
        }}
        onCancel={() => setConfirmClearChatsOpen(false)}
      />

      <ConfirmDialog
        open={confirmClearMemoriesOpen}
        title="Clear all memories?"
        description="This will erase all saved memories from Heart AI. Future chats will no longer reference these items."
        confirmLabel="Clear memories"
        onConfirm={() => {
          clearAllMemories();
          setConfirmClearMemoriesOpen(false);
        }}
        onCancel={() => setConfirmClearMemoriesOpen(false)}
      />
    </>
  );
}
