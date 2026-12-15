import { useId } from 'react';

interface KitengePatternProps {
  className?: string;
  opacity?: number;
}

/**
 * Low-contrast hand-coded SVG Kitenge geometric textile backdrop for TV & stage screens.
 * Keeps contrast super clear for 3-meter living room legibility.
 */
export function KitengeBackdrop({ className = '', opacity = 0.08 }: KitengePatternProps) {
  const patternId = useId().replace(/:/g, '');
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ opacity }}
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={`kitenge-bg-${patternId}`} width="96" height="96" patternUnits="userSpaceOnUse">
          <path
            d="M48 4 L92 48 L48 92 L4 48 Z"
            fill="none"
            stroke="#e09f3e"
            strokeWidth="2.5"
          />
          <path
            d="M48 18 L78 48 L48 78 L18 48 Z"
            fill="none"
            stroke="#f26419"
            strokeWidth="2"
          />
          <circle cx="48" cy="48" r="7" fill="#2d936c" />
          <circle cx="0" cy="0" r="6" fill="#1b9aaa" />
          <circle cx="96" cy="0" r="6" fill="#1b9aaa" />
          <circle cx="0" cy="96" r="6" fill="#1b9aaa" />
          <circle cx="96" cy="96" r="6" fill="#1b9aaa" />
          <path d="M0 48 H14 M82 48 H96 M48 0 V14 M48 82 V96" stroke="#e09f3e" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#kitenge-bg-${patternId})`} />
    </svg>
  );
}

/**
 * Crisp Kitenge & beadwork border accent strip for headers, lobbies, and podiums.
 */
export function KitengeBorderStrip({ className = '' }: { className?: string }) {
  const patternId = useId().replace(/:/g, '');
  return (
    <svg
      aria-hidden="true"
      className={`w-full h-3 block ${className}`}
      preserveAspectRatio="none"
      viewBox="0 0 600 16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={`kitenge-strip-${patternId}`} width="48" height="16" patternUnits="userSpaceOnUse">
          <rect width="48" height="16" fill="#13110f" />
          <polygon points="0,8 12,1 24,8 12,15" fill="#e09f3e" stroke="#13110f" strokeWidth="1.5" />
          <polygon points="24,8 36,1 48,8 36,15" fill="#2d936c" stroke="#13110f" strokeWidth="1.5" />
          <circle cx="12" cy="8" r="2.6" fill="#f26419" />
          <circle cx="36" cy="8" r="2.6" fill="#1b9aaa" />
          <circle cx="24" cy="2.5" r="1.4" fill="#f6f2ea" opacity="0.7" />
          <circle cx="24" cy="13.5" r="1.4" fill="#f6f2ea" opacity="0.7" />
        </pattern>
      </defs>
      <rect width="600" height="16" fill={`url(#kitenge-strip-${patternId})`} />
    </svg>
  );
}
