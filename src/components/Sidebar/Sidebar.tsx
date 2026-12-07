import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Brain,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { groupConversationsByDate } from '../../utils/dateGroups';
import { HeartAiLogo } from '../Icons/HeartAiLogo';
import { ConversationItem } from './ConversationItem';

function SidebarContent({ onCloseMobile }: { onCloseMobile?: () => void }) {
  const {
    conversations,
    activeConversationId,
    createNewChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    toggleSidebar,
    openSettings,
    settings,
    memories,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (conv) =>
        conv.title.toLowerCase().includes(q) ||
        conv.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const grouped = useMemo(
    () => groupConversationsByDate(filteredConversations),
    [filteredConversations]
  );

  const initials = settings.userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  const handleNewChat = () => {
    createNewChat();
    onCloseMobile?.();
  };

  const handleSelectConversation = (id: string) => {
    selectConversation(id);
    onCloseMobile?.();
  };

  return (
    <div className="flex flex-col h-full w-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] select-none">
      {/* Top Brand + Collapse */}
      <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-[var(--bg-hover)]/60 transition-colors"
        >
          <HeartAiLogo size={24} />
          <span className="font-serif text-[19px] font-medium tracking-tight text-[var(--text-primary)]">
            Heart AI
          </span>
        </button>

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* New Chat Button */}
      <div className="px-3 py-2">
        <button
          type="button"
          onClick={handleNewChat}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm font-medium shadow-sm hover:bg-[var(--bg-hover)]/70 transition-colors"
        >
          <Plus className="w-4 h-4 text-[var(--accent)]" />
          <span>New chat</span>
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-3 text-[var(--text-tertiary)] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full pl-8 pr-7 py-1.5 text-sm rounded-lg bg-[var(--bg-primary)]/60 border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 p-0.5 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation Groups */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
        {grouped.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs text-[var(--text-tertiary)]">
              {searchQuery
                ? 'No matching conversations found.'
                : 'Your recent conversations will appear here.'}
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label}>
              <h3 className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
                {group.label}
              </h3>
              <div className="space-y-0.5">
                <AnimatePresence initial={false}>
                  {group.items.map((conv) => (
                    <motion.div
                      key={conv.id}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <ConversationItem
                        conversation={conv}
                        isActive={conv.id === activeConversationId}
                        onSelect={() => handleSelectConversation(conv.id)}
                        onRename={(newTitle) => renameConversation(conv.id, newTitle)}
                        onDelete={() => deleteConversation(conv.id)}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom Memory, Settings & User Profile */}
      <div className="border-t border-[var(--border-subtle)] p-2.5 space-y-1">
        <button
          type="button"
          onClick={() => {
            openSettings('memory');
            onCloseMobile?.();
          }}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Brain className="w-4 h-4" />
            <span>Memory</span>
          </span>
          <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-tertiary)]">
            {settings.memoryEnabled ? memories.length : 'Off'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            openSettings('appearance');
            onCloseMobile?.();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={() => {
            openSettings('profile');
            onCloseMobile?.();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors text-left"
          title="Edit Profile & Preferences"
        >
          <div className="w-7 h-7 rounded-full bg-[var(--accent)] text-[#FAF9F6] flex items-center justify-center text-xs font-medium shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate">
              {settings.userName || 'User'}
            </p>
            <p className="text-[11px] text-[var(--text-tertiary)] truncate">
              {settings.workRole || 'Profile & Preferences'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed, mobileSidebarOpen, setMobileSidebarOpen } = useApp();

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 0 : 272 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="hidden md:block shrink-0 h-full overflow-hidden"
        aria-label="Conversation sidebar"
      >
        <div className="w-[272px] h-full">
          <SidebarContent />
        </div>
      </motion.aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-xl"
              aria-label="Mobile conversation sidebar"
            >
              <SidebarContent onCloseMobile={() => setMobileSidebarOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
