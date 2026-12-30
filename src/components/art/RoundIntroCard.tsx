import { useEffect, useState } from 'react';
import { coupleRoundTagline, coupleRoundTitle, type CoupleRoundState } from '../../shared/coupleRounds';
import { coupleRoundLine, coupleRoundName } from '../../shared/icebreakerRules';
import { FORMAT_META, formatLabel, normalizeLanguageMix, type IcebreakerSubType, type LanguageMix, type RoundFormat } from '../../shared/types';
import { RoundFormatIllustration } from './RoundFormatCards';

interface RoundIntroCardProps {
  roundKey: string;
  roundNumber: number;
  totalRounds: number;
  format: RoundFormat;
  /** Set for a host's own question: the name they gave their category. */
  ownCategory?: string;
  /** Set in a couples game: which kind of couple round this is. */
  coupleKind?: IcebreakerSubType;
  /** Set when a couples game is played in rounds of several questions. */
  coupleRound?: CoupleRoundState | null;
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
  ownCategory,
  coupleKind,
  coupleRound,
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
  const name = coupleRound ? coupleRoundTitle(coupleRound.kind, sw) : ownCategory ?? (coupleKind ? coupleRoundName(coupleKind, sw) : formatLabel(format, languageMix));
  const number = coupleRound?.number ?? roundNumber;
  const total = coupleRound?.total ?? totalRounds;
  const roundLine = sw ? `Raundi ${number} kati ya ${total}` : `Round ${number} of ${total}`;
  const tagline = coupleRound
    ? coupleRoundTagline(coupleRound.kind, sw)
    : ownCategory
      ? 'Questions your host wrote for this event'
      : coupleKind
        ? coupleRoundLine(coupleKind, sw)
        : FORMAT_META[format]?.tagline;

  return (
    <div
      className="fixed inset-0 z-40 mood-curtain flex items-center justify-center p-10 tv-round-intro-anim"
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
          <p className="text-2xl font-semibold text-muted">{roundLine}</p>
          <h2 className="text-7xl font-display text-fg leading-[1.05] break-words">{name}</h2>
          <p className="text-2xl text-soft leading-snug">{tagline}</p>
          {coupleRound && (
            <p className="text-2xl text-muted">
              {sw ? `Maswali ${coupleRound.questions}` : `${coupleRound.questions} questions`}
            </p>
          )}
          {isDoublePoints && (
            <p className="inline-block mt-2 px-4 py-1.5 rounded-lg bg-gold text-ink text-xl font-bold">
              {sw ? 'Raundi ya mwisho: alama mara mbili' : 'Last round: double points'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
