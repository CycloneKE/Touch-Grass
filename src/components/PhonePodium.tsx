import { AvatarMark } from './AvatarMark';
import { joinNames, placeName } from '../lib/podiumText';
import type { PodiumState } from '../shared/podium';

interface PhonePodiumProps {
  /** Null in the moment in which the TV names the winner. */
  podium: PodiumState | null;
  meId: string;
  /** There is no TV, so the phone itself has to show who came where. */
  onPhones: boolean;
  sw: boolean;
  ptsUnit: string;
}

/** The end of a game, one place at a time. With a TV, the phone sends people's eyes there. */
export function PhonePodium({ podium, meId, onPhones, sw, ptsUnit }: PhonePodiumProps) {
  const mine = podium?.shown.find((s) => s.players.some((p) => p.id === meId));
  const latest = podium?.shown[podium.shown.length - 1];

  if (onPhones && podium && latest) {
    const iAmOnIt = mine === latest;
    return (
      <div key={latest.place} role="status" className="my-auto text-center space-y-4">
        <p className="text-lg font-semibold text-muted">{placeName(latest.place, sw)}</p>
        <div className="flex flex-wrap justify-center gap-2 score-pop-anim">
          {latest.players.map((p) => (
            <AvatarMark key={p.id} avatarId={p.avatarId} size={latest.players.length > 1 ? 64 : 112} />
          ))}
        </div>
        <h2 className="text-4xl font-display break-words">{joinNames(latest.players.map((p) => p.name), sw)}</h2>
        <p className="text-xl font-bold tabular-nums">
          {latest.players[0].score} {ptsUnit}
        </p>
        {iAmOnIt && <p className="text-lg font-semibold text-accent">{sw ? 'Hiyo ni nafasi yako' : 'That is you'}</p>}
        <p className="text-base text-muted">
          {sw ? `Inayofuata: ${placeName(podium.next, sw).toLowerCase()}` : `Next: ${placeName(podium.next, sw).toLowerCase()}`}
        </p>
      </div>
    );
  }

  return (
    <div role="status" className="my-auto text-center space-y-3">
      {mine && (
        <p className="text-xl font-semibold text-accent">
          {sw ? `Uko ${placeName(mine.place, sw).toLowerCase()}` : `You are in ${placeName(mine.place, sw).toLowerCase()}`}
        </p>
      )}
      <h2 className="text-4xl font-display">{sw ? 'Tazama TV' : 'Look at the TV'}</h2>
    </div>
  );
}
