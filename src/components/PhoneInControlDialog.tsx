import type { PlayerPublic } from '../shared/types';
import { AvatarMark } from './AvatarMark';

interface PhoneInControlDialogProps {
  players: PlayerPublic[];
  controllerId: string | null;
  /** null: only the shared screen runs the game. */
  onPick: (playerId: string | null) => void;
  onClose: () => void;
}

/** Choose whose phone can start the game and move it on, so nobody needs the TV remote. */
export function PhoneInControlDialog({ players, controllerId, onPick, onClose }: PhoneInControlDialogProps) {
  const choice = 'min-h-[4rem] px-4 rounded-xl text-lg font-bold flex items-center gap-3 text-left cursor-pointer';
  const tone = (on: boolean) => (on ? 'bg-pick ring-4 ring-gold' : 'bg-well text-soft');
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-control-title"
      className="fixed inset-0 z-50 overflow-y-auto mood-curtain tv-safe-zone"
    >
      <div className="max-w-[72rem] mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 id="phone-control-title" className="text-4xl font-display">Who runs the game?</h2>
            <p className="text-lg text-soft">
              Their phone gets the buttons to start, show answers and go to the next round.
            </p>
          </div>
          <button
            type="button"
            data-tv-close
            onClick={onClose}
            className="min-h-[3.25rem] px-6 rounded-xl bg-raised text-lg font-bold cursor-pointer"
          >
            Cancel
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {players
            .filter((p) => p.connected)
            .map((p, i) => (
              <button
                key={p.id}
                type="button"
                // Nobody chosen yet: start on the first person rather than on "Nobody".
                data-tv-primary={p.id === controllerId || (controllerId === null && i === 0) ? '' : undefined}
                aria-pressed={p.id === controllerId}
                onClick={() => onPick(p.id)}
                className={`${choice} ${tone(p.id === controllerId)}`}
              >
                <AvatarMark avatarId={p.avatarId} size={44} />
                <span className="truncate">{p.name}</span>
              </button>
            ))}
          <button
            type="button"
            aria-pressed={controllerId === null}
            onClick={() => onPick(null)}
            className={`${choice} ${tone(controllerId === null)}`}
          >
            Nobody, this screen only
          </button>
        </div>
      </div>
    </div>
  );
}
