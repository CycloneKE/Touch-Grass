/**
 * Keyboard and remote-control rules for the TV host screen.
 *
 * Kept as plain functions (no React) so they can be tested on their own.
 * The TV screen calls these from one key listener.
 */
import type { GamePhase } from '../shared/types';

/** What the host screen should do when the "next" key is pressed. */
export type TvPrimaryAction =
  | 'start_game'
  | 'open_riddle'
  | 'skip_prompt'
  | 'next_step'
  | null;

/**
 * The single most useful action for each screen. Game Over has no key action on
 * purpose: "Play Again" resets the room, so it stays a deliberate click.
 */
export function primaryActionForPhase(phase: GamePhase, playerCount: number): TvPrimaryAction {
  switch (phase) {
    case 'LOBBY':
      return playerCount >= 1 ? 'start_game' : null;
    case 'TEGA_RITUAL':
      return 'open_riddle';
    case 'BLUFF_WRITE':
    case 'QUESTION_ACTIVE':
      return 'skip_prompt';
    case 'ROUND_REVEAL':
    case 'SCOREBOARD':
      return 'next_step';
    default:
      return null;
  }
}

/** Short label for the on-screen hint under the main button. */
export function primaryActionHint(phase: GamePhase): string | null {
  switch (phase) {
    case 'LOBBY':
    case 'TEGA_RITUAL':
    case 'BLUFF_WRITE':
    case 'QUESTION_ACTIVE':
    case 'ROUND_REVEAL':
    case 'SCOREBOARD':
      return 'Space or →';
    default:
      return null;
  }
}

/**
 * How long after a screen appears a key press is ignored. Question screens
 * show a 2.4 second round intro first, so an early tap must not reveal the
 * answer before anyone has seen the question.
 */
export function ignoreKeysForMs(phase: GamePhase): number {
  return phase === 'QUESTION_ACTIVE' || phase === 'BLUFF_WRITE' || phase === 'TEGA_RITUAL'
    ? 2600
    : 600;
}

/** Keys that mean "go on" on a keyboard, a presentation clicker or a TV remote. */
const NEXT_KEYS = new Set(['ArrowRight', 'PageDown', ' ', 'Spacebar', 'Enter', 'n', 'N']);

export interface TvKeyInfo {
  key: string;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  /** Tag name of the focused element, upper case, or '' when none. */
  targetTag: string;
  targetEditable: boolean;
}

/**
 * True when this key press should trigger the screen's main action.
 *
 * Space and Enter are left alone when a button or link has focus, because the
 * browser already "presses" it (acting twice would skip a screen). Arrow, Page
 * Down and N always work, except while typing in a field.
 */
export function isNextKey(e: TvKeyInfo): boolean {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (!NEXT_KEYS.has(e.key)) return false;
  if (e.targetEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.targetTag)) return false;
  const activates = e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter';
  if (activates && (e.targetTag === 'BUTTON' || e.targetTag === 'A')) return false;
  return true;
}

/** Competition ranking: players on the same score share a rank (1, 1, 3). */
export function rankByScore<T extends { score: number }>(players: readonly T[]): Array<{ player: T; rank: number }> {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return sorted.map((player) => ({
    player,
    rank: 1 + sorted.filter((other) => other.score > player.score).length,
  }));
}

/** Width of a score bar as a percentage, never so small that it disappears. */
export function scoreBarPercent(score: number, topScore: number): number {
  if (topScore <= 0) return 6;
  return Math.max(6, Math.min(100, Math.round((score / topScore) * 100)));
}
