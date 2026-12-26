import React, { useId } from 'react';

interface PaceLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  variant?: 'default' | 'mono';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 28, text: 'text-base', tag: 'text-[10px]' },
  md: { box: 34, text: 'text-lg', tag: 'text-[11px]' },
  lg: { box: 42, text: 'text-2xl', tag: 'text-xs' },
};

/**
 * Sovereign Indigo geometric PACE brand mark:
 * Indigo-to-Sky rounded badge with crisp white forward-momentum P mark.
 */
export const PaceLogo: React.FC<PaceLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  variant = 'default',
  className = '',
}) => {
  const dims = SIZE_MAP[size];
  const gradId = useId();

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        width={dims.box}
        height={dims.box}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 shadow-sm rounded-[11px]"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="58%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
        <rect
          width="40"
          height="40"
          rx="11"
          fill={variant === 'mono' ? '#0F172A' : `url(#${gradId})`}
        />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="10.25"
          stroke="#FFFFFF"
          strokeOpacity="0.18"
          strokeWidth="1.5"
        />
        {/* Crisp white geometric P stem & bowl */}
        <path
          d="M12.5 29.5V10.5H21.5C25.9183 10.5 29.5 13.8579 29.5 18C29.5 22.1421 25.9183 25.5 21.5 25.5H16.5"
          stroke="#FFFFFF"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Forward momentum chevron */}
        <path
          d="M19.4 15.2L22.8 18L19.4 20.8"
          stroke="#E0F2FE"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Momentum baseline */}
        <path
          d="M20.5 29.5H28.5"
          stroke="#BAE6FD"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] ${dims.text}`}
          >
            PACE
          </span>
          {showTagline && (
            <span
              className={`mt-0.5 font-medium text-[#64748B] dark:text-[#94A3B8] ${dims.tag}`}
            >
              Your money. Your momentum.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
