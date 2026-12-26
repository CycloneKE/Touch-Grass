/**
 * Small, pure helpers behind the phone controller, kept out of the screen so they
 * can be tested without a browser.
 */
import type { PhoneAction, PlayerPublic, PublicRoomState, RoundRevealSummary } from '../shared/types';
import { rankByScore } from './tvControls';

/** The one button the phone in control needs on this screen, worded as on the shared screen. */
export function phoneMainAction(
  room: Pick<PublicRoomState, 'phase' | 'roundIndex' | 'totalRounds'>,
  sw: boolean
): { action: PhoneAction; label: string } {
  switch (room.phase) {
    case 'LOBBY':
      return { action: 'start_game', label: sw ? 'Anza mchezo' : 'Start game' };
    case 'TEGA_RITUAL':
      return { action: 'open_riddle', label: sw ? 'Onyesha kitendawili' : 'Show the riddle' };
    case 'BLUFF_WRITE':
      return { action: 'skip_prompt', label: sw ? 'Nenda kwenye kura' : 'Go to voting' };
    case 'QUESTION_ACTIVE':
      return { action: 'skip_prompt', label: sw ? 'Onyesha jibu' : 'Show answer' };
    case 'ROUND_REVEAL':
      return {
        action: 'next_step',
        label:
          room.roundIndex + 1 >= room.totalRounds
            ? sw ? 'Matokeo ya mwisho' : 'Final scores'
            : sw ? 'Alama' : 'Scores',
      };
    case 'SCOREBOARD': {
      const next = room.roundIndex + 2;
      return {
        action: 'next_step',
        label:
          next === room.totalRounds
            ? sw ? 'Raundi ya mwisho' : 'Last round'
            : sw ? `Raundi ${next}` : `Round ${next}`,
      };
    }
    case 'GAME_OVER':
      return { action: 'play_again', label: sw ? 'Cheza tena' : 'Play again' };
  }
}

export type RoundOutcome =
  | { kind: 'scored'; points: number; reason: string }
  | { kind: 'none' };

/**
 * What happened to this player in the round that just ended. The server already
 * says who scored and why; the phone only has to say it back to the player.
 */
export function myRoundOutcome(
  reveal: RoundRevealSummary | null | undefined,
  playerId: string,
  lastPointsDelta: number
): RoundOutcome {
  const entry = reveal?.winners.find((w) => w.playerId === playerId);
  const points = lastPointsDelta > 0 ? lastPointsDelta : entry?.points ?? 0;
  if (points > 0) return { kind: 'scored', points, reason: entry?.reason ?? '' };
  return { kind: 'none' };
}

/** Whole seconds left on the timer, never negative. */
export function secondsLeft(timerEndsAt: number | null | undefined, now: number): number {
  if (!timerEndsAt) return 0;
  return Math.max(0, Math.ceil((timerEndsAt - now) / 1000));
}

/** Share of the timer still left, from 1 (full) down to 0. */
export function timerFraction(
  timerEndsAt: number | null | undefined,
  durationMs: number,
  now: number
): number {
  if (!timerEndsAt || durationMs <= 0) return 0;
  return Math.max(0, Math.min(1, (timerEndsAt - now) / durationMs));
}

export interface StandingRow<T> {
  player: T;
  rank: number;
}

/**
 * The rows a phone shows on the standings: the top few, plus this player when they
 * are further down so they can always find themselves.
 */
export function standingsWindow<T extends Pick<PlayerPublic, 'id' | 'score'>>(
  players: readonly T[],
  meId: string,
  topCount = 5
): { top: StandingRow<T>[]; me: StandingRow<T> | null } {
  const ranked = rankByScore(players);
  const top = ranked.slice(0, topCount);
  const me = ranked.find((r) => r.player.id === meId) ?? null;
  const meInTop = top.some((r) => r.player.id === meId);
  return { top, me: me && !meInTop ? me : null };
}

/** "A", "B", "C"... for option numbers 0, 1, 2... */
export function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}
