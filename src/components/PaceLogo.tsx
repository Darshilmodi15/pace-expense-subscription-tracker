import React from 'react';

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
 * Original geometric PACE brand mark: forward-momentum P-ribbon symbolizing
 * proactive cash-flow pacing and directional clarity.
 */
export const PaceLogo: React.FC<PaceLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  variant = 'default',
  className = '',
}) => {
  const dims = SIZE_MAP[size];

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        width={dims.box}
        height={dims.box}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="40"
          height="40"
          rx="11"
          className={
            variant === 'mono'
              ? 'fill-[#10141B] dark:fill-[#F3F5F8]'
              : 'fill-[#0D1A16] dark:fill-[#0F241D]'
          }
        />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="10.25"
          stroke={variant === 'mono' ? 'currentColor' : '#2EE6A6'}
          strokeOpacity={variant === 'mono' ? 0.2 : 0.35}
          strokeWidth="1.5"
        />
        {/* Vertical stem */}
        <path
          d="M12.5 29.5V10.5H21.5C25.9183 10.5 29.5 13.8579 29.5 18C29.5 22.1421 25.9183 25.5 21.5 25.5H16.5"
          stroke={variant === 'mono' ? '#FFFFFF' : '#2EE6A6'}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Forward momentum chevron inside counter */}
        <path
          d="M19.2 15.2L22.6 18L19.2 20.8"
          stroke={variant === 'mono' ? '#FFFFFF' : '#E8FFF6'}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Forward baseline pulse */}
        <path
          d="M20.5 29.5H28.5"
          stroke={variant === 'mono' ? '#FFFFFF' : '#14B881'}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-extrabold tracking-tight text-[#10141B] dark:text-[#F3F5F8] ${dims.text}`}
          >
            PACE
          </span>
          {showTagline && (
            <span
              className={`mt-0.5 font-medium text-[#5C6675] dark:text-[#8E99AA] ${dims.tag}`}
            >
              Your money. Your momentum.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
