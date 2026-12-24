import { AvatarMark } from '../AvatarMark';
import type { PlayerPublic } from '../../shared/types';

interface PodiumIllustrationProps {
  players: PlayerPublic[];
  className?: string;
}

const STEPS = [
  { place: 2, box: 'h-24 rounded-t-xl bg-[#d5dbe6] text-ink', avatar: 72 },
  { place: 1, box: 'h-36 rounded-t-xl bg-gold text-ink', avatar: 104 },
  { place: 3, box: 'h-16 rounded-t-xl bg-[#d98d5b] text-ink', avatar: 72 },
];

/** Winners' podium in silver, gold and bronze, each player's animal standing on their step. */
export function PodiumIllustration({ players, className = '' }: PodiumIllustrationProps) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div
      className={`rounded-2xl bg-panel px-5 pt-6 overflow-hidden ${className}`}
      role="region"
      aria-label="Winner podium showing the top three players"
    >
      <div className="flex items-end justify-center max-w-xl mx-auto">
        {STEPS.map(({ place, box, avatar }) => {
          const player = sorted[place - 1];
          return (
            <div key={place} className="flex-1 min-w-0 flex flex-col items-center">
              {player && (
                <>
                  <AvatarMark avatarId={player.avatarId} size={avatar} />
                  <p className="mt-2 px-1 text-lg font-bold text-fg truncate max-w-full">{player.name}</p>
                  <p className="mb-2 text-base font-semibold text-muted tabular-nums">{player.score} points</p>
                </>
              )}
              <div className={`w-full flex items-center justify-center font-display text-4xl ${box}`}>{place}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
