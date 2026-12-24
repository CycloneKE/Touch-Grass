import { Suspense, lazy, useLayoutEffect, useRef, type ReactNode } from 'react';
import type { CupLiveMatch } from '../../shared/cupLink';
import { useTvTextSize } from '../../lib/useTvTextSize';

const ReferencePhoto = lazy(() =>
  import('../art/ReferencePhoto').then((m) => ({ default: m.ReferencePhoto }))
);

/** Mounted while the screen belongs to the crowd, so everything on it is sized for the room. */
export function CrowdTextSize() {
  useTvTextSize();
  return null;
}

/**
 * Shrinks its content until it all fits on the screen. Nobody can scroll the TV while the phone
 * is in control, so nothing may hang off the bottom.
 */
export function FitToScreen({ on, children }: { on: boolean; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const [box, content] = [outer.current, inner.current];
    if (!on || !box || !content) return;
    const fit = () => {
      content.style.setProperty('zoom', '1');
      const top = box.getBoundingClientRect().top + window.scrollY;
      const room = window.innerHeight - top - 24;
      const scale = Math.min(1, room / content.getBoundingClientRect().height);
      content.style.setProperty('zoom', String(Math.max(0.4, scale)));
    };
    fit();
    // Content changes, not size changes: fitting changes the size itself.
    const observer = new MutationObserver(fit);
    observer.observe(content, { childList: true, subtree: true, characterData: true });
    // Load events do not bubble, so a picture that arrives late is caught on the way down.
    content.addEventListener('load', fit, true);
    window.addEventListener('resize', fit);
    void document.fonts?.ready.then(fit);
    return () => {
      observer.disconnect();
      content.removeEventListener('load', fit, true);
      window.removeEventListener('resize', fit);
      content.style.removeProperty('zoom');
    };
  }, [on]);

  return (
    <div ref={outer}>
      <div ref={inner}>{children}</div>
    </div>
  );
}

interface CrowdMatchProps {
  match: CupLiveMatch;
  pictureId?: string;
  swahili: boolean;
}

/** A match as the crowd sees it while the moderator's phone holds the controls and the answer. */
export function CrowdMatch({ match, pictureId, swahili }: CrowdMatchProps) {
  return (
    <div className="max-w-[72rem] mx-auto space-y-6">
      <p className="text-center text-xl font-bold text-accent">
        {match.label} ·{' '}
        {match.isTiebreak
          ? swahili ? 'Swali la kuvunja sare' : 'Sudden-death question'
          : swahili
            ? `Swali ${match.questionNumber} kati ya ${match.questionCount}`
            : `Question ${match.questionNumber} of ${match.questionCount}`}
      </p>
      <div className="grid grid-cols-2 gap-4">
        {([
          [match.teamA, match.scoreA, 'text-accent'],
          [match.teamB, match.scoreB, 'text-info'],
        ] as const).map(([name, score, colour], i) => (
          <div key={i} className="px-6 py-4 rounded-2xl bg-panel flex items-center justify-between gap-4">
            <span className="text-2xl sm:text-3xl font-bold min-w-0 break-words">{name}</span>
            <span className={`text-6xl font-extrabold font-mono-tabular ${colour}`}>{score}</span>
          </div>
        ))}
      </div>
      <div className="p-8 rounded-2xl bg-panel space-y-6 text-center">
        {pictureId && (
          <div className="max-w-[26rem] mx-auto">
            <Suspense fallback={null}>
              <ReferencePhoto photoId={pictureId} languageMix={swahili ? 'swahili' : 'english'} />
            </Suspense>
          </div>
        )}
        <h2 className="text-3xl sm:text-5xl font-question leading-tight text-balance">{match.question}</h2>
        {match.answerShown && (
          <div className="p-6 rounded-xl bg-well border border-good/55 space-y-2">
            <p className="text-lg font-bold text-good">{swahili ? 'Jibu' : 'Answer'}</p>
            <p className="text-3xl sm:text-4xl font-bold">{match.answer}</p>
            {match.note && <p className="text-xl text-soft">{match.note}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
