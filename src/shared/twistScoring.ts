/**
 * Scoring for the "Closest Guess" twist in Una Uhakika?
 *
 * Kept free of any server or UI code so it can be unit tested on its own.
 *
 * Rules, in plain words:
 *  - Whoever is nearest to the true value wins the full round points.
 *    If several players tie for nearest, they all win the full points.
 *  - A bullseye (exactly right) earns an extra 100 points.
 *  - Players who miss the top spot still earn something if they were close:
 *    within 10% of the true value earns half the points, within 25% earns a quarter.
 *    (Year questions measure 10% and 25% against a scale of 30 instead, see scoreScale.)
 *  - Anyone who finished first or within 10% counts as "correct" for streaks.
 */

export interface GuessEntry {
  playerId: string;
  guess: number;
  submittedAt: number;
}

export interface GuessResult {
  playerId: string;
  guess: number;
  /** Absolute distance from the true value. */
  diff: number;
  points: number;
  /** True when this guess should keep or build the player's streak. */
  counted: boolean;
  /** Short human reason shown on the reveal screen. */
  reason: string;
}

export const BULLSEYE_BONUS = 100;

/** Accepts "5,199", "5 199", "47.6", " 1000 " and returns null for anything that is not a plain number. */
export function parseGuess(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && Math.abs(raw) < 1e12 ? raw : null;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[,\s]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && Math.abs(n) < 1e12 ? n : null;
}

/** Formats a number with thousands separators, keeping decimals if present. */
export function formatGuess(n: number): string {
  return n.toLocaleString('en-KE', { maximumFractionDigits: 2 });
}

export function scoreClosestGuesses(
  entries: GuessEntry[],
  target: number,
  basePoints: number,
  /**
   * What "10%" and "25%" are measured against. Defaults to the true value.
   * Years need a small scale (for example 30), because 10% of the year 1899
   * is 190 years, which would make almost any guess look close.
   */
  scale?: number
): GuessResult[] {
  if (entries.length === 0) return [];

  const yardstick = scale && scale > 0 ? scale : Math.abs(target);
  const withDiff = entries.map((e) => ({ ...e, diff: Math.abs(e.guess - target) }));
  const best = Math.min(...withDiff.map((e) => e.diff));

  return withDiff.map((e) => {
    const relative = yardstick === 0 ? e.diff : e.diff / yardstick;

    if (e.diff === best) {
      const bullseye = e.diff === 0;
      return {
        playerId: e.playerId,
        guess: e.guess,
        diff: e.diff,
        points: basePoints + (bullseye ? BULLSEYE_BONUS : 0),
        counted: true,
        reason: bullseye ? 'Bullseye! Exactly right' : 'Closest guess',
      };
    }
    if (relative <= 0.1) {
      return {
        playerId: e.playerId,
        guess: e.guess,
        diff: e.diff,
        points: Math.round(basePoints * 0.5),
        counted: true,
        reason: 'So close (within 10%)',
      };
    }
    if (relative <= 0.25) {
      return {
        playerId: e.playerId,
        guess: e.guess,
        diff: e.diff,
        points: Math.round(basePoints * 0.25),
        counted: false,
        reason: 'In the neighbourhood (within 25%)',
      };
    }
    return {
      playerId: e.playerId,
      guess: e.guess,
      diff: e.diff,
      points: 0,
      counted: false,
      reason: 'Too far off',
    };
  });
}
