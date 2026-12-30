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
 * The arrows themselves are handled for every page in remoteNavigation.ts.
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
 * purpose: a new game ends the celebration, so it takes a press on a button.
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
    case 'PODIUM':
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
    case 'PODIUM':
      return 'OK or Space';
    default:
      return null;
  }
}

/**
 * How long after a screen appears a key press is ignored. Question screens
 * show a 2.4 second round intro first, so an early tap must not reveal the
 * answer before anyone has seen the question. The podium is pressed through one
 * place at a time, so a double press must not skip one, and one press too many
 * must not start a new game before the winner has been seen.
 */
export function ignoreKeysForMs(phase: GamePhase): number {
  if (phase === 'PODIUM') return 1000;
  if (phase === 'GAME_OVER') return 2500;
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

/**
 * The direction a D-pad or arrow key points, or null for any other key.
 *
 * No field may trap the highlight. Up and down always leave a text box, while
 * left and right still move the typing cursor inside it (remoteNavigation.ts
 * lets them leave once the cursor reaches either end). A dropdown lets every
 * arrow pass; OK opens it for changing (see remoteNavigation.ts).
 */
export function directionForKey(e: TvKeyInfo): TvDirection | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.targetEditable) return null;
  const inText = e.targetTag === 'INPUT' || e.targetTag === 'TEXTAREA';
  if (inText && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return null;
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
  return ['Escape', 'GoBack', 'BrowserBack', 'XF86Back', 'Backspace'].includes(e.key);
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
 * TV menu does it: only buttons lying that way count, and the nearest one wins.
 * Distance is measured between edges, so a wide button just below is not passed
 * over because its middle is far away. Middles only settle near-ties.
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
  const horizontal = dir === 'left' || dir === 'right';
  const forward = dir === 'right' || dir === 'down';
  // Start and end of a rectangle along the direction of travel, and across it.
  const along = (r: TvRect) => (horizontal ? [r.left, r.left + r.width] : [r.top, r.top + r.height]);
  const across = (r: TvRect) => (horizontal ? [r.top, r.top + r.height] : [r.left, r.left + r.width]);
  const middle = ([start, end]: number[]) => (start + end) / 2;
  const [fromStart, fromEnd] = along(from);
  const [fromSideStart, fromSideEnd] = across(from);

  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((c, i) => {
    if (!allowed(i)) return;
    const [start, end] = along(c);
    const gap = forward ? start - fromEnd : fromStart - end;
    // Beside us rather than beyond us: not this way. Slight overlaps are fine.
    if (gap < -Math.min(end - start, fromEnd - fromStart) / 2) return;
    const [sideStart, sideEnd] = across(c);
    const sideGap = Math.max(0, sideStart - fromSideEnd, fromSideStart - sideEnd);
    const drift = Math.abs(middle([sideStart, sideEnd]) - middle([fromSideStart, fromSideEnd]));
    const score = Math.max(0, gap) + sideGap * 2 + drift * 0.1;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/**
 * For TV browsers that draw their own pointer: the button nearest to it, so the
 * moderator only has to get close. A button under the pointer always wins (the
 * smallest, if they are nested). Returns -1 when nothing is within `reach`.
 */
export function pickNearestToPoint(
  x: number,
  y: number,
  candidates: readonly TvRect[],
  reach: number
): number {
  let best = -1;
  let bestDistance = Infinity;
  let bestArea = Infinity;
  candidates.forEach((c, i) => {
    const dx = Math.max(0, c.left - x, x - (c.left + c.width));
    const dy = Math.max(0, c.top - y, y - (c.top + c.height));
    const distance = Math.hypot(dx, dy);
    const area = c.width * c.height;
    if (distance > reach) return;
    if (distance < bestDistance || (distance === bestDistance && area < bestArea)) {
      best = i;
      bestDistance = distance;
      bestArea = area;
    }
  });
  return best;
}

/**
 * An Android device that is not a phone and has no touch screen: a TV or TV box
 * whose browser does not say so. Tablets report touch points.
 */
export function isUntouchableAndroid(ua: string, maxTouchPoints: number): boolean {
  return /Android/i.test(ua) && !/Mobile/i.test(ua) && maxTouchPoints === 0;
}

/** True when the browser says it is running on a TV. Many TV browsers do not say so. */
export function isTvUserAgent(ua: string): boolean {
  if (/\bMobile\b/.test(ua) && /Tizen/.test(ua) && !/TV/.test(ua)) return false;
  return /SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|VIDAA|BRAVIA|GoogleTV|Google TV|Android ?TV|\bAFT[A-Z0-9]+|Viera|Roku|MiTV|TV Bro|CrKey/i.test(
    ua
  );
}

/**
 * Recognises a pointer driven by a direction pad from how it moves. A D-pad
 * pointer only travels in straight lines, across and then up or down; a hand on
 * a mouse almost never does. Feed it each movement; it answers true once it has
 * seen a clear run each way with nothing slanted between them.
 */
export class DpadPointerDetector {
  private horizontal = 0;
  private vertical = 0;
  private slanted = 0;
  private slantedEver = 0;

  push(dx: number, dy: number): boolean {
    if (dx === 0 && dy === 0) return this.detected;
    if (dx !== 0 && dy !== 0) {
      this.slanted++;
      this.slantedEver++;
      this.horizontal = 0;
      this.vertical = 0;
    } else {
      this.slanted = 0;
      if (dx !== 0) this.horizontal++;
      else this.vertical++;
    }
    return this.detected;
  }

  get detected(): boolean {
    return this.horizontal >= 8 && this.vertical >= 8;
  }

  /** It has moved at a slant a few times, which a direction pad does not do. */
  get movedByHand(): boolean {
    return this.slantedEver >= 3;
  }

  /** Several slanted movements in a row: this is a real mouse after all. */
  get looksLikeMouse(): boolean {
    return this.slanted >= 5;
  }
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
