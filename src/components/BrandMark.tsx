interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Touch Grass mark: a tuft of grass with the sun beside it, on a deep green tile.
 * Same artwork as public/icon.svg and the home-screen icons.
 */
export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="16" fill="#1d3b2e" />
      <path d="M29 52 C20 46 15 36 14 24 C22 31 27 41 29 52Z" fill="#2d936c" />
      <path d="M35 52 C44 46 49 36 50 24 C42 31 37 41 35 52Z" fill="#2d936c" />
      <path d="M32 52 C26 40 27 24 32 10 C37 24 38 40 32 52Z" fill="#5fd39a" />
      <circle cx="47" cy="15" r="5" fill="#e09f3e" />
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
