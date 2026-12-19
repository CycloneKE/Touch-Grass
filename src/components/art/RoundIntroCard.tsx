import { useEffect, useState } from 'react';
import { FORMAT_META, formatLabel, normalizeLanguageMix, type LanguageMix, type RoundFormat } from '../../shared/types';
import { RoundFormatIllustration } from './RoundFormatCards';

interface RoundIntroCardProps {
  roundKey: string;
  roundNumber: number;
  totalRounds: number;
  format: RoundFormat;
  isDoublePoints?: boolean;
  languageMix?: LanguageMix;
}

/**
 * Full-screen title shown for about 2.4 seconds when a round starts, so the
 * room knows what kind of question is coming. A tap or any key skips it.
 */
export function RoundIntroCard({
  roundKey,
  roundNumber,
  totalRounds,
  format,
  isDoublePoints = false,
  languageMix,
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

  const sw = normalizeLanguageMix(languageMix) === 'swahili';
  const name = formatLabel(format, languageMix);
  const roundLine = sw ? `Raundi ${roundNumber} kati ya ${totalRounds}` : `Round ${roundNumber} of ${totalRounds}`;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#13110f] flex items-center justify-center p-10 tv-round-intro-anim"
      role="status"
      aria-live="polite"
      aria-label={`${roundLine}: ${name}`}
      onClick={() => setVisible(false)}
    >
      <div className="w-full max-w-[64rem] grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-12 items-center">
        <div className="rounded-2xl overflow-hidden">
          <RoundFormatIllustration format={format} />
        </div>
        <div className="space-y-4">
          <p className="text-2xl font-semibold text-[#a89f91]">{roundLine}</p>
          <h2 className="text-7xl font-extrabold font-display text-[#f6f2ea] leading-[1.05]">{name}</h2>
          <p className="text-2xl text-[#cfc6b8] leading-snug">{FORMAT_META[format]?.tagline}</p>
          {isDoublePoints && (
            <p className="inline-block mt-2 px-4 py-1.5 rounded-lg bg-[#e09f3e] text-[#13110f] text-xl font-bold">
              {sw ? 'Raundi ya mwisho: alama mara mbili' : 'Last round: double points'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
