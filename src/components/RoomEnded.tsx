import { useEffect, useRef } from 'react';
import { AvatarMark } from './AvatarMark';
import { focusForRemote } from '../lib/remoteNavigation';
import { soundFx } from '../lib/soundFx';
import { rankByScore } from '../lib/tvControls';
import type { PlayerPublic } from '../shared/types';

interface RoomEndedProps {
  /** As they stood when this screen last heard from the game. */
  players: readonly PlayerPublic[];
  sw: boolean;
  /** The shared screen, read from across the room. */
  large?: boolean;
  onExitHome: () => void;
}

/** The server no longer has this room, so nothing pressed on the old screen could work. */
export function RoomEnded({ players, sw, large = false, onExitHome }: RoomEndedProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    soundFx.stopPartyBeat();
    if (large && buttonRef.current) focusForRemote(buttonRef.current);
  }, [large]);
  const standings = players.some((p) => p.score > 0) ? rankByScore(players).slice(0, 8) : [];

  return (
    <div className={`min-h-dvh text-fg flex flex-col justify-center gap-6 p-5 mx-auto text-center ${large ? 'max-w-3xl' : 'max-w-md'}`}>
      <div className="space-y-2" role="alert">
        <h1 className={`font-display ${large ? 'text-5xl' : 'text-3xl'}`}>{sw ? 'Chumba hiki kimefungwa' : 'This room has ended'}</h1>
        <p className={`text-muted ${large ? 'text-xl' : 'text-base'}`}>
          {sw
            ? 'Mchezo hauwezi kuendelea hapa. Fungueni chumba kipya ili mcheze tena.'
            : 'The game cannot go on here. Open a new room to play again.'}
        </p>
      </div>
      {standings.length > 0 && (
        <div className="space-y-2 text-left">
          <p className={`text-muted font-semibold ${large ? 'text-lg' : 'text-sm'}`}>{sw ? 'Alama za mwisho' : 'The last scores'}</p>
          <ul className={`grid gap-2 ${large && standings.length > 4 ? 'sm:grid-cols-2' : ''}`}>
            {standings.map(({ player, rank }) => (
              <li key={player.id} className={`flex items-center gap-3 px-4 py-2 rounded-xl bg-panel font-semibold ${large ? 'text-xl' : ''}`}>
                <span className="w-6 text-right tabular-nums text-muted">{rank}</span>
                <AvatarMark avatarId={player.avatarId} size={large ? 44 : 32} />
                <span className="flex-1 min-w-0 truncate">{player.name}</span>
                <span className="tabular-nums">{player.score}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        ref={buttonRef}
        type="button"
        data-tv-primary
        onClick={onExitHome}
        className={`min-h-[52px] px-8 rounded-xl bg-gold text-ink font-bold ${large ? 'text-xl self-center' : 'w-full text-base'}`}
      >
        {sw ? 'Rudi mwanzo' : 'Back to home'}
      </button>
    </div>
  );
}
