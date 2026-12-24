import { useLayoutEffect } from 'react';

/** Sizes everything on a shared screen to the display, so it reads the same on a laptop and a TV. */
export function useTvTextSize(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.style.fontSize;
    root.style.fontSize = 'clamp(16px, min(1.15vw, 2.05vh), 44px)';
    return () => {
      root.style.fontSize = previous;
    };
  }, []);
}
