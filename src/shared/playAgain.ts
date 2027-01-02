import { EMPTY_EVENT } from './events.ts';
import { formatLabel, type PlayerPublic, type PublicRoomState } from './types.ts';

/**
 * Whether to ask, before another game in the same room, if the scores go on. A Ranked night always
 * starts from zero, and there is nothing to ask when nobody has a point.
 */
export function offersScoreChoice(room: {
  ranked?: PublicRoomState['ranked'];
  players?: readonly Pick<PlayerPublic, 'score'>[];
}): boolean {
  return !room.ranked && (room.players ?? []).some((p) => p.score > 0);
}

export const keepScoresLabel = (sw: boolean) => (sw ? 'Cheza tena, alama ziendelee' : 'Play again, keep scores');
export const startFreshLabel = (sw: boolean) => (sw ? 'Anza upya kutoka sifuri' : 'Start from zero');

/** Before a game that goes on from earlier ones. */
export function carryingOnLine(games: number, sw: boolean): string {
  if (games === 1) return sw ? 'Alama za mchezo uliopita zinaendelea.' : 'The scores from the last game carry on.';
  return sw ? `Alama za michezo ${games} zinaendelea.` : `The scores from ${games} games carry on.`;
}

export const changeGameLabel = (sw: boolean) => (sw ? 'Badilisha mchezo' : 'Change the game');

/** What "play again" will play, so that a change made on the final screen can be seen. */
export function nextGameLine(room: Pick<PublicRoomState, 'eventName' | 'formats' | 'languageMix'>, sw: boolean): string | null {
  const name = room.eventName === EMPTY_EVENT.name ? '' : room.eventName;
  const n = room.formats?.length ?? 0;
  const categories = n === 0 ? '' : n === 1 ? formatLabel(room.formats![0], room.languageMix) : sw ? `aina ${n} za maswali` : `${n} categories`;
  const parts = [...new Set([name, categories])].filter(Boolean).join(', ');
  return parts && `${sw ? 'Mchezo ujao' : 'Next game'}: ${parts}`;
}

/** On the final screen. `earlier` counts the games before the one that has just ended. */
export function gamesTogetherLine(earlier: number, sw: boolean): string | null {
  if (earlier < 1) return null;
  return sw ? `Alama za michezo ${earlier + 1} kwa jumla` : `Scores from ${earlier + 1} games together`;
}
