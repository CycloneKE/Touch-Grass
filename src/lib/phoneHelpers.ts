/**
 * Small, pure helpers behind the phone controller, kept out of the screen so they
 * can be tested without a browser.
 */
import type { PhoneAction, PlayerPublic, PublicRoomState, RoundRevealSummary } from '../shared/types';
import { coupleRoundTitle, roundResultLine, type CoupleRoundState } from '../shared/coupleRounds';
import { keepScoresLabel, offersScoreChoice } from '../shared/playAgain';
import { showPlaceLabel } from './podiumText';
import { rankByScore } from './tvControls';

/** Couples: "Round 2 of 6 · question 3 of 4", so nobody has to count. */
export function coupleRoundProgress(round: CoupleRoundState, sw: boolean): string {
  return sw
    ? `Raundi ${round.number} kati ya ${round.total} · swali ${round.question} kati ya ${round.questions}`
    : `Round ${round.number} of ${round.total} · question ${round.question} of ${round.questions}`;
}

/** The scores after a couples round: who took it, and what comes next. */
export function coupleRoundEnding(
  room: Pick<PublicRoomState, 'coupleRound' | 'roundWinners'>,
  sw: boolean
): { result: string; next: string } | null {
  const round = room.coupleRound;
  if (!round) return null;
  const last = round.next !== null && round.number + 1 === round.total;
  const title = round.next ? coupleRoundTitle(round.next, sw) : '';
  return {
    result: roundResultLine(round.kind, round.number, room.roundWinners ?? [], sw),
    next: !round.next
      ? ''
      : last
        ? sw ? `Raundi ya mwisho: ${title}. Kila swali lina alama mara mbili.` : `Last round: ${title}. Every question is worth double.`
        : sw ? `Inayofuata: ${title}` : `Next: ${title}`,
  };
}

/** The one button the phone in control needs on this screen, worded as on the shared screen. */
export function phoneMainAction(
  room: Pick<PublicRoomState, 'phase' | 'roundIndex' | 'totalRounds'> & Partial<Pick<PublicRoomState, 'coupleRound' | 'podium' | 'ranked' | 'players'>>,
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
      if (room.coupleRound && room.coupleRound.question < room.coupleRound.questions) {
        return { action: 'next_step', label: sw ? 'Swali linalofuata' : 'Next question' };
      }
      return {
        action: 'next_step',
        label:
          room.roundIndex + 1 >= room.totalRounds
            ? sw ? 'Matokeo ya mwisho' : 'Final scores'
            : sw ? 'Alama' : 'Scores',
      };
    case 'SCOREBOARD': {
      const next = room.coupleRound ? room.coupleRound.number + 1 : room.roundIndex + 2;
      return {
        action: 'next_step',
        label:
          next === (room.coupleRound?.total ?? room.totalRounds)
            ? sw ? 'Raundi ya mwisho' : 'Last round'
            : sw ? `Raundi ${next}` : `Round ${next}`,
      };
    }
    case 'PODIUM':
      return { action: 'next_step', label: showPlaceLabel(room.podium?.next ?? 1, sw) };
    case 'GAME_OVER':
      return {
        action: 'play_again',
        label: offersScoreChoice(room) ? keepScoresLabel(sw) : sw ? 'Cheza tena' : 'Play again',
      };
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
