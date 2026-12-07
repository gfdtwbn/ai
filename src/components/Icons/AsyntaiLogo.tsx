interface AsyntaiLogoProps {
  className?: string;
  size?: number;
}

/**
 * Original geometric Asyntai emblem inspired by calm editorial minimalism.
 */
export function AsyntaiLogo({ className = '', size = 24 }: AsyntaiLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        fill="var(--accent)"
      />
      <path
        d="M16 7.5L22.5 23.5H19.6L18.1 19.6H13.9L12.4 23.5H9.5L16 7.5ZM14.75 17.2H17.25L16 13.75L14.75 17.2Z"
        fill="#FAF9F6"
      />
      <circle cx="23.5" cy="9.5" r="1.6" fill="#FAF9F6" fillOpacity="0.9" />
    </svg>
  );
}
