import { BRAND_NAME } from '../shared/brand';
import { SYMBOL } from '../shared/brandSymbol';

/** The grass and sun alone, for small places. Give it a label when no name stands beside it. */
export function BrandSymbol({ className = '', label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox={`${SYMBOL.left} ${SYMBOL.top} ${SYMBOL.size} ${SYMBOL.size}`}
      className={`shrink-0 ${className}`}
      data-brand-symbol
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {SYMBOL.blades.map((blade) => (
        <path key={blade.d} d={blade.d} fill={blade.colour} />
      ))}
      <circle cx={SYMBOL.sun.x} cy={SYMBOL.sun.y} r={SYMBOL.sun.r} fill={SYMBOL.sun.colour} />
    </svg>
  );
}

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Leaves out the name on the narrowest phones, for headers that are already full. */
  nameMayHide?: boolean;
  className?: string;
}

const SIZE_STYLES = {
  sm: 'text-base',
  md: 'text-xl',
  lg: 'text-3xl',
  xl: 'text-3xl sm:text-5xl',
};

/** The whole logo: the symbol and the game's name, set in the display lettering. */
export function BrandLogo({ size = 'md', nameMayHide = false, className = '' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-[0.3em] font-display leading-none whitespace-nowrap shrink-0 text-accent ${SIZE_STYLES[size]} ${className}`}
    >
      <BrandSymbol className="size-[1.4em]" />
      <span className={nameMayHide ? 'max-[359px]:sr-only' : ''}>{BRAND_NAME}</span>
    </span>
  );
}
