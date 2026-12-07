import { motion } from 'framer-motion';
import { getModelById } from '../../config/models';
import { useApp } from '../../context/AppContext';
import { HeartAiLogo } from '../Icons/HeartAiLogo';

export function TypingIndicator() {
  const { currentModelId, activeRouteState } = useApp();
  const targetModel = getModelById(activeRouteState?.modelId || currentModelId);
  const autoPrefix = activeRouteState?.routedFromAuto ? 'Auto → ' : '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18 }}
      className="flex items-start gap-3.5 py-2"
      aria-live="polite"
      aria-label={`${targetModel.shortName} is thinking`}
    >
      <div className="mt-0.5 shrink-0">
        <HeartAiLogo size={24} pulse />
      </div>
      <div className="flex items-center gap-2 pt-1">
        <div className="flex items-center gap-1">
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
              transition={{
                duration: 1.05,
                repeat: Infinity,
                delay: dot * 0.16,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
        <span className="text-xs text-[var(--text-tertiary)]">
          {targetModel.kind === 'image'
            ? `${autoPrefix}Generating image with ${targetModel.shortName}...`
            : targetModel.kind === 'tool'
              ? `${autoPrefix}Running ${targetModel.shortName}...`
              : `${autoPrefix}${targetModel.shortName} is responding...`}
        </span>
      </div>
    </motion.div>
  );
}
