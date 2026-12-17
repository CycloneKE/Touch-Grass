interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Kanga Diamond Emblem — the unified Touch Grass brand mark matching the favicon.
 */
export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="32" height="32" rx="8" fill="#13110f" />
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.25"
        stroke="#f6f2ea"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      <path d="M16 5.5 L26.5 16 L16 26.5 L5.5 16 Z" stroke="#e09f3e" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="4" fill="#2d936c" />
    </svg>
  );
}

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_STYLES = {
  sm: { icon: 24, text: 'text-base' },
  md: { icon: 28, text: 'text-xl' },
  lg: { icon: 34, text: 'text-2xl' },
};

/**
 * Clean single-line brand lockup for headers across Landing, TV, Phone, Pass & Play, and utility views.
 */
export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const cfg = SIZE_STYLES[size];
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <BrandMark size={cfg.icon} />
      <span className={`${cfg.text} font-extrabold font-display tracking-tight text-[#f6f2ea]`}>
        Touch Grass
      </span>
    </span>
  );
}
