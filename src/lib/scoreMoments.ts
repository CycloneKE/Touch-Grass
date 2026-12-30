import type { PlayerPublic, RoundRevealSummary } from '../shared/types';

/** Something worth cheering when an answer is shown. */
export interface ScoreMoment {
  playerId: string;
  name: string;
  kind: 'streak' | 'fooled';
  count: number;
}

/** Not every right answer in a row, or the same player would be cheered on every question. */
const STREAKS = [3, 5, 7, 10, 15, 20];

/** The best moments of the question just answered, biggest first. Usually there are none. */
export function scoreMoments(
  reveal: Pick<RoundRevealSummary, 'winners' | 'bluffOptions'> | null | undefined,
  players: Pick<PlayerPublic, 'id' | 'name' | 'streak'>[]
): ScoreMoment[] {
  if (!reveal) return [];
  const moments: ScoreMoment[] = [];
  for (const p of players) {
    const fooled = (reveal.bluffOptions ?? [])
      .filter((b) => !b.isReal && b.authorId === p.id)
      .reduce((sum, b) => sum + (b.voterIds ?? []).filter((id) => id !== p.id).length, 0);
    if (fooled >= 2) moments.push({ playerId: p.id, name: p.name, kind: 'fooled', count: fooled });
    // Someone who skipped keeps an old streak, so only those who scored now count.
    const scored = reveal.winners.some((w) => w.playerId === p.id);
    if (scored && STREAKS.includes(p.streak)) {
      moments.push({ playerId: p.id, name: p.name, kind: 'streak', count: p.streak });
    }
  }
  return moments.sort((a, b) => b.count - a.count);
}

export function scoreMomentText(m: Pick<ScoreMoment, 'kind' | 'count'>, swahili: boolean): string {
  if (m.kind === 'fooled') return swahili ? `Umedanganya watu ${m.count}` : `Fooled ${m.count} people`;
  return swahili ? `${m.count} mfululizo` : `${m.count} in a row`;
}

/** The same for the TV, where it has to say who. */
export function namedMomentText(m: ScoreMoment, swahili: boolean): string {
  if (m.kind === 'fooled') return swahili ? `${m.name} amedanganya watu ${m.count}` : `${m.name} fooled ${m.count} people`;
  return `${m.name}: ${scoreMomentText(m, swahili)}`;
}
