import React from 'react';

interface VerifiedBadgeProps {
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Serrated green verification seal with an inner white checkmark.
 */
export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  size = 20,
  className = '',
  label = 'حساب موثّق',
}) => {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      data-testid="verified-badge"
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center align-middle ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-xs"
      >
        <path
          d="M12 1.2L14.35 3.18L17.39 2.66L18.49 5.51L21.34 6.61L20.82 9.65L22.8 12L20.82 14.35L21.34 17.39L18.49 18.49L17.39 21.34L14.35 20.82L12 22.8L9.65 20.82L6.61 21.34L5.51 18.49L2.66 17.39L3.18 14.35L1.2 12L3.18 9.65L2.66 6.61L5.51 5.51L6.61 2.66L9.65 3.18L12 1.2Z"
          fill="#16A34A"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M8.3 12.25L10.75 14.7L15.9 9.55"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};
