import { BRAND_NAME } from '../shared/brand';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_STYLES = {
  sm: 'text-base',
  md: 'text-xl',
  lg: 'text-3xl',
  xl: 'text-5xl sm:text-6xl',
};

/** The game's name, set in the display lettering. Used in every header and on the loading screen. */
export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <span className={`font-display leading-none whitespace-nowrap shrink-0 text-accent ${SIZE_STYLES[size]} ${className}`}>
      {BRAND_NAME}
    </span>
  );
}
