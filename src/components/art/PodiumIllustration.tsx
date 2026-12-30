import { AvatarMark } from '../AvatarMark';
import type { PodiumStep } from '../../shared/podium';

interface PodiumIllustrationProps {
  /** Only the places that may be seen. */
  places: PodiumStep[];
  /** While places are still being revealed: all three steps stand there, some of them empty. */
  revealing?: boolean;
  sw?: boolean;
  className?: string;
}

const STEPS = [
  { place: 2, box: 'h-24 rounded-t-xl bg-[#d5dbe6] text-ink', avatar: 72 },
  { place: 1, box: 'h-36 rounded-t-xl bg-gold text-ink', avatar: 104 },
  { place: 3, box: 'h-16 rounded-t-xl bg-[#a9b4c9] text-ink', avatar: 72 },
];
/** More than this on one step would not fit. */
const MAX_ON_STEP = 3;

/** Winners' podium in silver, gold and bronze, each player's animal standing on their step. */
export function PodiumIllustration({ places, revealing = false, sw = false, className = '' }: PodiumIllustrationProps) {
  if (places.length === 0 && !revealing) return null;
  return (
    <div
      className={`rounded-2xl bg-panel px-5 pt-6 overflow-hidden ${className}`}
      role="region"
      aria-label="Winner podium showing the top three places"
    >
      {/* While revealing, the height is kept, so nothing jumps when the next player steps up. */}
      <div className={`flex items-end justify-center max-w-xl mx-auto ${revealing ? 'min-h-[17rem]' : ''}`}>
        {STEPS.map(({ place, box, avatar }) => {
          const step = places.find((s) => s.place === place);
          // A tie leaves the next place empty. Once everything is shown, that step goes away.
          if (!step && !revealing) return null;
          const shown = step?.players.slice(0, MAX_ON_STEP) ?? [];
          const more = (step?.players.length ?? 0) - shown.length;
          return (
            <div key={place} className="flex-1 min-w-0 flex flex-col items-center">
              {step && (
                <div className={`w-full flex flex-col items-center ${revealing ? 'score-pop-anim' : ''}`}>
                  <div className="flex justify-center">
                    {shown.map((p) => (
                      <AvatarMark key={p.id} avatarId={p.avatarId} size={shown.length > 1 ? avatar / 2 : avatar} />
                    ))}
                  </div>
                  <div className="mt-2 w-full text-center">
                    {shown.map((p) => (
                      <p key={p.id} className="px-1 text-lg leading-snug font-bold text-fg truncate">{p.name}</p>
                    ))}
                    {more > 0 && <p className="text-base font-semibold text-soft">+{more}</p>}
                  </div>
                  <p className="mb-2 text-base font-semibold text-muted tabular-nums">{sw ? `Alama ${step.players[0].score}` : `${step.players[0].score} points`}</p>
                </div>
              )}
              <div className={`w-full flex items-center justify-center font-display text-4xl ${box}`}>{place}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
