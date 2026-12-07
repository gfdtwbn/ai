import { motion } from 'framer-motion';
import { BookOpen, Code2, Lightbulb, PenLine } from 'lucide-react';
import { HeartAiLogo } from '../Icons/HeartAiLogo';

interface WelcomeScreenProps {
  onSelectSuggestion: (prompt: string) => void;
}

const SUGGESTIONS = [
  {
    title: 'Explain something',
    description: 'Break down a complex topic in clear, simple terms',
    prompt: 'Explain how neural networks learn patterns in simple, intuitive terms.',
    icon: BookOpen,
  },
  {
    title: 'Write something',
    description: 'Draft an email, article, or polished copy',
    prompt: 'Write a clear, welcoming introduction message for visitors on my website.',
    icon: PenLine,
  },
  {
    title: 'Help me code',
    description: 'Debug an issue, write a snippet, or review logic',
    prompt: 'Show me a clean JavaScript fetch example with proper error handling.',
    icon: Code2,
  },
  {
    title: 'Brainstorm ideas',
    description: 'Explore fresh angles, names, or product strategies',
    prompt: 'Brainstorm 5 creative ways an AI assistant can improve customer onboarding.',
    icon: Lightbulb,
  },
];

export function WelcomeScreen({ onSelectSuggestion }: WelcomeScreenProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-2xl text-center"
      >
        <motion.div
          className="inline-flex items-center justify-center mb-5"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <HeartAiLogo size={42} pulse />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.06 }}
          className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[var(--text-primary)] mb-2.5"
        >
          What can I help you with?
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.12 }}
          className="text-sm sm:text-base text-[var(--text-secondary)] mb-8"
        >
          Ask anything. Explore ideas. Get things done.
        </motion.p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {SUGGESTIONS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.title}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: 0.14 + 0.05 * idx,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => onSelectSuggestion(item.prompt)}
                className="group flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/60 transition-colors text-left shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              >
                <div className="mt-0.5 p-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-colors shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)] mb-0.5">
                    {item.title}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.description}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
