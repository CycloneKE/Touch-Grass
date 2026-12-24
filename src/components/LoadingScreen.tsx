import { useEffect, useState } from 'react';
import { BrandLogo } from './BrandMark';
import { LetterTop } from './kit/BottleTop';

interface LoadingScreenProps {
  /** Signals that real startup readiness checks (e.g. auth state) have completed. */
  ready: boolean;
  /** Shortest time on screen, so the loader never flashes past. */
  minDurationMs?: number;
  /** Safety timeout so slow networks never trap the user on the loader. */
  maxDurationMs?: number;
  /** Short, plain-language line for screen readers. */
  label?: string;
}

/** Launch screen: the game's name over four bottle tops that hop in turn until the game is ready. */
export function LoadingScreen({
  ready,
  minDurationMs = 700,
  maxDurationMs = 5000,
  label = 'Getting the game ready',
}: LoadingScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [mounted, setMounted] = useState(true);
  const leaving = (minElapsed && ready) || timedOut;

  useEffect(() => {
    const min = window.setTimeout(() => setMinElapsed(true), minDurationMs);
    const max = window.setTimeout(() => setTimedOut(true), maxDurationMs);
    return () => {
      window.clearTimeout(min);
      window.clearTimeout(max);
    };
  }, [minDurationMs, maxDurationMs]);

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setMounted(false), 260);
    return () => window.clearTimeout(id);
  }, [leaving]);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] mood-curtain flex flex-col items-center justify-center gap-10 transition-opacity duration-200 ${
        leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-label={label}
      data-tv-scope={leaving ? undefined : ''}
    >
      <BrandLogo size="xl" />
      <div className="flex gap-3">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="loader-top" style={{ animationDelay: `${i * 130}ms` }}>
            <LetterTop index={i} size={52} />
          </span>
        ))}
      </div>
    </div>
  );
}
