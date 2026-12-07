import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, Brain, Menu, PanelLeft, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getModelById } from '../../config/models';
import { useAutoScroll } from '../../hooks/useAutoScroll';
import { HeartAiLogo } from '../Icons/HeartAiLogo';
import { Composer } from '../Composer/Composer';
import { ModelSelector } from '../Composer/ModelSelector';
import { MessageBubble } from '../Message/MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { WelcomeScreen } from './WelcomeScreen';

export function ChatArea() {
  const {
    activeConversation,
    isActiveGenerating,
    sendMessage,
    stopGeneration,
    sidebarCollapsed,
    toggleSidebar,
    setMobileSidebarOpen,
    createNewChat,
    setComposerDraft,
    settings,
    currentModelId,
    memories,
    openSettings,
  } = useApp();

  const activeModel = getModelById(currentModelId);

  const [focusTrigger, setFocusTrigger] = useState(0);

  const messageCount = activeConversation?.messages.length ?? 0;
  const scrollDependency = `${activeConversation?.id ?? 'welcome'}-${messageCount}-${isActiveGenerating}`;
  const {
    scrollContainerRef,
    bottomAnchorRef,
    showScrollButton,
    handleScroll,
    scrollToBottom,
  } = useAutoScroll(scrollDependency);

  const densitySpacingClass =
    settings.chatDensity === 'compact'
      ? 'space-y-4 py-4'
      : settings.chatDensity === 'spacious'
        ? 'space-y-8 py-8'
        : 'space-y-6 py-6';

  const handleSelectSuggestion = (prompt: string) => {
    setComposerDraft(prompt);
    setFocusTrigger((n) => n + 1);
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 h-full bg-[var(--bg-primary)] relative">
      {/* Top Minimal Header */}
      <header className="flex items-center justify-between h-13 min-h-[52px] px-3 sm:px-5 border-b border-[var(--border-subtle)]/60 bg-[var(--bg-primary)]/90 backdrop-blur-sm z-10">
        <div className="flex items-center gap-2 min-w-0">
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="md:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            aria-label="Open sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Desktop expand toggle when collapsed */}
          {sidebarCollapsed && (
            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={toggleSidebar}
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={createNewChat}
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                title="New chat"
                aria-label="New chat"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}

          {(!activeConversation || sidebarCollapsed) && (
            <div className="flex items-center gap-2 md:hidden">
              <HeartAiLogo size={20} />
              <span className="font-serif text-base font-medium text-[var(--text-primary)]">
                Heart AI
              </span>
            </div>
          )}

          {activeConversation && (
            <h2 className="text-sm font-medium text-[var(--text-primary)] truncate max-w-[220px] sm:max-w-md pl-1">
              {activeConversation.title}
            </h2>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {settings.memoryEnabled && (
            <button
              type="button"
              onClick={() => openSettings('memory')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
              title="Manage Memory & Context"
            >
              <Brain className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Memory{memories.length > 0 ? ` (${memories.length})` : ''}</span>
            </button>
          )}
          <div className="hidden sm:block">
            <ModelSelector disabled={isActiveGenerating} placement="down" />
          </div>
          <span
            className="sm:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
            title={`Active model: ${activeModel.name}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {activeModel.shortName}
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      {!activeConversation || activeConversation.messages.length === 0 ? (
        <div className="flex-1 flex flex-col justify-between overflow-y-auto">
          <WelcomeScreen onSelectSuggestion={handleSelectSuggestion} />
          <div className="sticky bottom-0 bg-gradient-to-t from-[var(--bg-primary)] via-[var(--bg-primary)] to-transparent pt-2">
            <Composer
              onSend={sendMessage}
              onStop={stopGeneration}
              isGenerating={isActiveGenerating}
              focusTrigger={focusTrigger}
            />
          </div>
        </div>
      ) : (
        <>
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto scroll-smooth"
          >
            <div className={`w-full max-w-3xl mx-auto px-4 sm:px-6 ${densitySpacingClass}`}>
              {activeConversation.messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  conversationId={activeConversation.id}
                  isGenerating={isActiveGenerating}
                />
              ))}

              <AnimatePresence>
                {isActiveGenerating && <TypingIndicator />}
              </AnimatePresence>

              <div ref={bottomAnchorRef} className="h-2" />
            </div>
          </div>

          {/* Scroll to bottom floating button */}
          <AnimatePresence>
            {showScrollButton && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.9, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 8 }}
                transition={{ duration: 0.15 }}
                onClick={() => scrollToBottom('smooth')}
                className="absolute bottom-32 right-5 sm:right-8 z-20 p-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] shadow-md hover:bg-[var(--bg-hover)] transition-colors"
                aria-label="Scroll to latest message"
                title="Scroll to bottom"
              >
                <ArrowDown className="w-4 h-4" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Fixed Bottom Composer */}
          <div className="bg-[var(--bg-primary)] border-t border-transparent">
            <Composer
              onSend={sendMessage}
              onStop={stopGeneration}
              isGenerating={isActiveGenerating}
              focusTrigger={focusTrigger}
            />
          </div>
        </>
      )}
    </main>
  );
}
