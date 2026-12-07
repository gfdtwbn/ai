import { motion } from 'framer-motion';

interface HeartAiLogoProps {
  className?: string;
  size?: number;
  pulse?: boolean;
}

/**
 * Original geometric Heart AI emblem with optional subtle heartbeat animation.
 */
export function HeartAiLogo({
  className = '',
  size = 24,
  pulse = false,
}: HeartAiLogoProps) {
  return (
    <motion.div
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      animate={
        pulse
          ? {
              scale: [1, 1.09, 1, 1.05, 1],
            }
          : undefined
      }
      transition={
        pulse
          ? {
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : undefined
      }
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.96 }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="28" height="28" rx="8.5" fill="var(--accent)" />
        <path
          d="M16 23.2C15.65 23.2 15.32 23.07 15.06 22.84C11.18 19.44 8.5 16.92 8.5 13.58C8.5 11.12 10.38 9.25 12.78 9.25C14.15 9.25 15.34 9.91 16 10.92C16.66 9.91 17.85 9.25 19.22 9.25C21.62 9.25 23.5 11.12 23.5 13.58C23.5 16.92 20.82 19.44 16.94 22.84C16.68 23.07 16.35 23.2 16 23.2Z"
          fill="#FAF9F6"
        />
        <circle cx="22.8" cy="8.4" r="1.45" fill="#FAF9F6" fillOpacity="0.92" />
      </svg>
    </motion.div>
  );
}
