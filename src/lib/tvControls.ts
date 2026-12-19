/**
 * Keyboard and remote-control rules for the TV host screen.
 *
 * A TV remote has a direction pad (up, down, left, right), an OK button and a
 * Back button. The screen works the way a smart-TV menu does:
 *   - the arrows move a visible highlight from button to button,
 *   - OK presses the highlighted button (each screen starts on its main button),
 *   - Back pauses or resumes a running question,
 *   - Space, Page Down and N always do the main action, for keyboards and
 *     presentation clickers that have no direction pad.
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
 * purpose: "Play Again" resets the room, so it stays a deliberate press.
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
      return 'OK or Space';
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

function isTyping(e: TvKeyInfo): boolean {
  return e.targetEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.targetTag);
}

function isPlain(e: TvKeyInfo): boolean {
  return !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e);
}

/** Keys that mean "go on" on a keyboard, a presentation clicker or a TV remote. */
const NEXT_KEYS = new Set([' ', 'Spacebar', 'Enter', 'PageDown', 'n', 'N', 'MediaTrackNext']);

/**
 * True when this key press should trigger the screen's main action.
 *
 * Space and Enter (the remote's OK) are left alone when a button or link has
 * focus, because the browser already presses that button; acting as well would
 * skip a screen. Page Down and N always work, except while typing in a field.
 */
export function isNextKey(e: TvKeyInfo): boolean {
  if (!isPlain(e)) return false;
  if (!NEXT_KEYS.has(e.key)) return false;
  const activates = e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter';
  if (activates && (e.targetTag === 'BUTTON' || e.targetTag === 'A')) return false;
  return true;
}

export type TvDirection = 'up' | 'down' | 'left' | 'right';

/** The direction a D-pad or arrow key points, or null for any other key. */
export function directionForKey(e: TvKeyInfo): TvDirection | null {
  if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return null;
  switch (e.key) {
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    case 'ArrowLeft':
      return 'left';
    case 'ArrowRight':
      return 'right';
    default:
      return null;
  }
}

/**
 * The remote's Back button. Browsers on smart TVs report it as "GoBack",
 * "BrowserBack" or "Escape"; on a laptop it is Escape. Backspace counts too,
 * because some TV browsers send it, but never while typing.
 */
export function isBackKey(e: TvKeyInfo): boolean {
  if (!isPlain(e)) return false;
  return ['Escape', 'GoBack', 'BrowserBack', 'Backspace'].includes(e.key);
}

/** P, or the remote's play/pause button. */
export function isPauseKey(e: TvKeyInfo): boolean {
  if (!isPlain(e)) return false;
  return e.key === 'p' || e.key === 'P' || e.key === 'MediaPlayPause';
}

export interface TvRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Which button the highlight moves to when a direction is pressed, the way a
 * TV menu does it: only buttons lying that way count, and the nearest one wins,
 * with sideways drift counting double so the highlight keeps to its row or column.
 * Returns the index into `candidates`, or -1 when nothing lies that way (the
 * highlight then stays put rather than jumping somewhere unexpected).
 */
export function pickSpatialTarget(from: TvRect, candidates: readonly TvRect[], dir: TvDirection): number {
  const horizontal = dir === 'left' || dir === 'right';
  // Left and right stay on the same row: at the end of a row the highlight
  // stops, rather than leaping to a button in another part of the screen.
  // Up and down prefer the same column, but may drift to reach the next row.
  const overlaps = (c: TvRect) =>
    horizontal
      ? c.top < from.top + from.height && c.top + c.height > from.top
      : c.left < from.left + from.width && c.left + c.width > from.left;
  const inLane = candidates.map(overlaps);
  const best = pickNearest(from, candidates, dir, (i) => inLane[i]);
  if (best >= 0 || horizontal) return best;
  return pickNearest(from, candidates, dir, () => true);
}

function pickNearest(
  from: TvRect,
  candidates: readonly TvRect[],
  dir: TvDirection,
  allowed: (index: number) => boolean
): number {
  const fx = from.left + from.width / 2;
  const fy = from.top + from.height / 2;
  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((c, i) => {
    if (!allowed(i)) return;
    const cx = c.left + c.width / 2;
    const cy = c.top + c.height / 2;
    let along: number;
    let across: number;
    switch (dir) {
      case 'right':
        along = c.left - (from.left + from.width);
        if (cx <= fx + 1) return;
        across = Math.abs(cy - fy);
        break;
      case 'left':
        along = from.left - (c.left + c.width);
        if (cx >= fx - 1) return;
        across = Math.abs(cy - fy);
        break;
      case 'down':
        along = c.top - (from.top + from.height);
        if (cy <= fy + 1) return;
        across = Math.abs(cx - fx);
        break;
      case 'up':
        along = from.top - (c.top + c.height);
        if (cy >= fy - 1) return;
        across = Math.abs(cx - fx);
        break;
    }
    const score = Math.max(0, along) + across * 2;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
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
