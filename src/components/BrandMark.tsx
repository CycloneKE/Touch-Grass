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

interface AnimatedBrandMarkProps extends BrandMarkProps {
  /** Normalized pointer offset in [-1, 1] used to bend the blades and shift the sun slightly. */
  interactiveOffset?: { x: number; y: number };
  /** Incrementing key triggers a fresh wind-gust rustle and expanding golden sun ripple. */
  gustKey?: number;
}

/**
 * Animated Touch Grass emblem for the loading screen: tile settles in, grass blades sprout
 * and sway slowly in the breeze, and the savanna gold sun rises with a warm halo pulse.
 * Responds interactively to pointer parallax and tap gusts.
 */
export function AnimatedBrandMark({
  size = 112,
  className = '',
  interactiveOffset,
  gustKey = 0,
}: AnimatedBrandMarkProps) {
  const ox = interactiveOffset ? Math.max(-1, Math.min(1, interactiveOffset.x)) : 0;
  const oy = interactiveOffset ? Math.max(-1, Math.min(1, interactiveOffset.y)) : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <defs>
        <clipPath id="tg-logo-tile-clip">
          <rect width="64" height="64" rx="16" />
        </clipPath>
      </defs>

      <rect className="tg-logo-tile" width="64" height="64" rx="16" fill="#1d3b2e" />

      {/* Subtle inner dawn vignette clipped cleanly inside the rounded tile */}
      <g clipPath="url(#tg-logo-tile-clip)">
        <circle
          cx="47"
          cy="15"
          r="24"
          fill="#e09f3e"
          fillOpacity="0.14"
          style={{
            transform: `translate(${(ox * 3.5).toFixed(2)}px, ${(oy * 2.8).toFixed(2)}px)`,
            transition: 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </g>

      {/* Sun halo & tap-triggered expanding ripple */}
      <circle className="tg-logo-sun-halo" cx="47" cy="15" r="5" fill="#e09f3e" />
      {gustKey > 0 && (
        <circle
          key={`ripple-${gustKey}`}
          className="tg-logo-sun-ripple"
          cx="47"
          cy="15"
          r="5"
          fill="none"
          stroke="#ebb156"
          strokeWidth="1.5"
        />
      )}

      {/* Left grass blade: grow -> slow sway -> tap gust -> pointer bend */}
      <g
        style={{
          transformBox: 'view-box',
          transform: `rotate(${(ox * 8 - oy * 2).toFixed(2)}deg)`,
          transformOrigin: '29px 52px',
          transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <g key={`left-gust-${gustKey}`} className={gustKey > 0 ? 'tg-logo-blade-gust-left' : undefined}>
          <g className="tg-logo-blade-left-sway">
            <path
              className="tg-logo-blade-left-grow"
              d="M29 52 C20 46 15 36 14 24 C22 31 27 41 29 52Z"
              fill="#2d936c"
            />
          </g>
        </g>
      </g>

      {/* Right grass blade */}
      <g
        style={{
          transformBox: 'view-box',
          transform: `rotate(${(ox * 9 + oy * 2).toFixed(2)}deg)`,
          transformOrigin: '35px 52px',
          transition: 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <g key={`right-gust-${gustKey}`} className={gustKey > 0 ? 'tg-logo-blade-gust-right' : undefined}>
          <g className="tg-logo-blade-right-sway">
            <path
              className="tg-logo-blade-right-grow"
              d="M35 52 C44 46 49 36 50 24 C42 31 37 41 35 52Z"
              fill="#2d936c"
            />
          </g>
        </g>
      </g>

      {/* Center hero grass blade */}
      <g
        style={{
          transformBox: 'view-box',
          transform: `rotate(${(ox * 11).toFixed(2)}deg)`,
          transformOrigin: '32px 52px',
          transition: 'transform 340ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <g key={`center-gust-${gustKey}`} className={gustKey > 0 ? 'tg-logo-blade-gust-center' : undefined}>
          <g className="tg-logo-blade-center-sway">
            <path
              className="tg-logo-blade-center-grow"
              d="M32 52 C26 40 27 24 32 10 C37 24 38 40 32 52Z"
              fill="#5fd39a"
            />
          </g>
        </g>
      </g>

      {/* Sun disk with delicate parallax shift */}
      <g
        style={{
          transform: `translate(${(ox * 2.4).toFixed(2)}px, ${(oy * 2).toFixed(2)}px)`,
          transition: 'transform 480ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <circle className="tg-logo-sun" cx="47" cy="15" r="5" fill="#e09f3e" />
      </g>
    </svg>
  );
}
