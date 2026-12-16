import { useEffect, useState } from 'react';
import { FORMAT_META, type RoundFormat } from '../../shared/types';
import { RoundFormatIllustration } from './RoundFormatCards';

interface RoundIntroCardProps {
  roundKey: string;
  roundNumber: number;
  totalRounds: number;
  format: RoundFormat;
  isDoublePoints?: boolean;
}

/**
 * TV 2.5-second Round Title Card intro overlay.
 * Displays the East African illustrated card for the active round format,
 * automatically fading away after ~2.4s (or immediately if dismissed / reduced-motion).
 */
export function RoundIntroCard({
  roundKey,
  roundNumber,
  totalRounds,
  format,
  isDoublePoints = false,
}: RoundIntroCardProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReduced ? 1400 : 2400;
    const timer = window.setTimeout(() => setVisible(false), duration);
    // A key press (keyboard, clicker or TV remote) skips the intro, like a tap.
    const onKey = () => setVisible(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [roundKey]);

  if (!visible) return null;

  const meta = FORMAT_META[format];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#13110f]/90 backdrop-blur-sm flex items-center justify-center p-6 tv-round-intro-anim"
      role="status"
      aria-live="polite"
      aria-label={`Starting Round ${roundNumber}: ${meta.label}`}
      onClick={() => setVisible(false)}
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#201d1a] border-2 border-[#e09f3e]/60 p-6 sm:p-8 space-y-5 shadow-2xl text-center">
        <div className="flex items-center justify-between text-xs font-mono-tabular text-[#e09f3e]">
          <span>
            ROUND {roundNumber} OF {totalRounds}
          </span>
          {isDoublePoints && (
            <span className="font-bold text-[#f26419]">2× FINAL COMEBACK</span>
          )}
        </div>

        <div className="max-w-sm mx-auto rounded-2xl overflow-hidden">
          <RoundFormatIllustration format={format} />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-[#f6f2ea]">
            {meta.label}
          </h2>
          <p className="text-sm text-[#a89f91]">{meta.tagline}</p>
        </div>

        <p className="text-sm text-[#a89f91]/75">Tap or press any key to jump straight in</p>
      </div>
    </div>
  );
}
