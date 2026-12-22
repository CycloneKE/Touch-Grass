import { COUNTY_FACTS_PART_1 } from './countyFactsPart1';
import { COUNTY_FACTS_PART_2 } from './countyFactsPart2';
import type { CountyFactCategory, CountyFactItem, PromptItem } from './types';

export const COUNTY_FACTS: CountyFactItem[] = [
  ...COUNTY_FACTS_PART_1,
  ...COUNTY_FACTS_PART_2,
];

/**
 * How hard each county question is, judged one by one. Anything not listed is medium.
 * (Difficulty used to come from how sure we were of the source, so "Which is the longest
 * river in Kenya?" paid out as a hard question.)
 */
const EASY_FACT_IDS = new Set([
  'cf-001-his', 'cf-001-geo', 'cf-001-eco', 'cf-003-geo', 'cf-005-his', 'cf-005-tou', 'cf-004-geo',
  'cf-012-eco', 'cf-019-cul', 'cf-020-eco', 'cf-021-eco', 'cf-022-geo', 'cf-022-his', 'cf-022-eco',
  'cf-027-geo', 'cf-027-tou', 'cf-027-cul', 'cf-028-his', 'cf-031-tou', 'cf-032-geo', 'cf-032-tou',
  'cf-032-cul', 'cf-033-his', 'cf-033-tou', 'cf-033-cul', 'cf-034-tou', 'cf-034-cul', 'cf-035-his',
  'cf-035-geo', 'cf-035-eco', 'cf-037-geo', 'cf-037-cul', 'cf-041-tou', 'cf-042-geo', 'cf-045-his',
  'cf-045-eco', 'cf-047-his', 'cf-047-geo', 'cf-047-tou', 'cf-047-eco', 'cf-047-cul', 'cf-002-eco',
  'cf-006-tou',
]);

const HARD_FACT_IDS = new Set([
  'cf-002-his', 'cf-002-geo', 'cf-004-his', 'cf-004-cul', 'cf-006-his', 'cf-006-geo', 'cf-006-cul',
  'cf-007-tou', 'cf-008-geo', 'cf-008-tou', 'cf-008-eco', 'cf-008-cul', 'cf-009-geo', 'cf-009-tou',
  'cf-009-cul', 'cf-010-his', 'cf-011-cul', 'cf-013-his', 'cf-013-geo', 'cf-013-tou', 'cf-013-eco',
  'cf-013-cul', 'cf-014-geo', 'cf-014-tou', 'cf-015-his', 'cf-015-geo', 'cf-015-tou', 'cf-016-geo',
  'cf-017-geo', 'cf-017-tou', 'cf-018-geo', 'cf-018-tou', 'cf-020-geo', 'cf-020-tou', 'cf-021-his',
  'cf-021-geo', 'cf-021-cul', 'cf-023-his', 'cf-024-geo', 'cf-024-tou', 'cf-024-eco', 'cf-024-cul',
  'cf-025-geo', 'cf-025-cul', 'cf-026-his', 'cf-026-tou', 'cf-028-eco', 'cf-028-cul', 'cf-029-his',
  'cf-029-tou', 'cf-030-his', 'cf-030-eco', 'cf-030-cul', 'cf-031-geo', 'cf-031-cul', 'cf-032-his',
  'cf-035-tou', 'cf-036-his', 'cf-036-geo', 'cf-036-tou', 'cf-036-cul', 'cf-037-his', 'cf-038-his',
  'cf-038-geo', 'cf-038-tou', 'cf-038-cul', 'cf-039-his', 'cf-040-his', 'cf-040-tou', 'cf-041-his',
  'cf-041-geo', 'cf-043-tou', 'cf-044-his', 'cf-044-tou', 'cf-044-eco', 'cf-045-geo', 'cf-046-his',
  'cf-046-geo', 'cf-046-tou', 'cf-046-eco', 'cf-046-cul',
]);

function deterministicPickDistractors(
  target: CountyFactItem,
  allFacts: CountyFactItem[],
  count = 3
): string[] {
  const seenAnswers = new Set<string>([target.answer.trim().toLowerCase()]);
  const sameGroupPool: string[] = [];
  const fallbackCountyPool: string[] = [];

  for (const item of allFacts) {
    if (item.countyCode === target.countyCode) continue;
    const ans = item.answer.trim();
    const norm = ans.toLowerCase();
    if (!ans || seenAnswers.has(norm)) continue;

    if (item.answerGroup === target.answerGroup) {
      seenAnswers.add(norm);
      sameGroupPool.push(ans);
    } else if (item.answerGroup === 'county_name') {
      fallbackCountyPool.push(ans);
    }
  }

  // Shuffle sameGroupPool so every round gets fresh plausible wrong answers from other counties
  const shuffledSame = [...sameGroupPool].sort(() => Math.random() - 0.5);
  const picks = shuffledSame.slice(0, count);

  if (picks.length < count) {
    const uniqueFallback = Array.from(
      new Set(fallbackCountyPool.filter((c) => !seenAnswers.has(c.toLowerCase())))
    ).sort(() => Math.random() - 0.5);
    for (const fb of uniqueFallback) {
      if (picks.length >= count) break;
      picks.push(fb);
    }
  }

  return picks;
}

export function countyFactToPromptItem(
  fact: CountyFactItem,
  allFacts: CountyFactItem[] = COUNTY_FACTS
): PromptItem {
  const wrongAnswers = deterministicPickDistractors(fact, allFacts, 3);
  const options = [fact.answer, ...wrongAnswers];

  const tier: PromptItem['tier'] = EASY_FACT_IDS.has(fact.id)
    ? 'rahisi'
    : HARD_FACT_IDS.has(fact.id)
    ? 'ngumu'
    : 'kati';

  const energies: PromptItem['energies'] =
    fact.category === 'Culture and Food' || fact.category === 'Tourism'
      ? ['chill', 'lit']
      : ['chill', 'lit', 'savage'];

  return {
    id: fact.id,
    format: 'county_clash',
    tier,
    modes: ['couples', 'squad', 'big_room'],
    occasions: ['squad', 'family', 'pub', 'couples', 'icebreaker'],
    energies,
    // The stored wording starts with "County Clash:"; players just see the question.
    prompt: fact.questionPrompt.replace(/^County Clash:\s*/i, ''),
    options,
    correctIndex: 0,
    // Nobody thinks of counties by their register number, so the answer is just the name.
    answer:
      fact.answer.trim().toLowerCase() === fact.county.trim().toLowerCase()
        ? fact.answer
        : `${fact.answer} (${fact.county})`,
    culturalNote: fact.culturalNote,
    category: fact.category,
    countyName: `${fact.county} (${fact.countyCode})`,
    reviewed: fact.reviewed,
    reviewerNote: fact.reviewerNote ?? `Source: ${fact.source} · Confidence: ${fact.confidence}`,
  };
}

export function buildCountyClashPrompts(
  facts: CountyFactItem[] = COUNTY_FACTS,
  categoryFilter?: CountyFactCategory | 'all'
): PromptItem[] {
  const filtered =
    categoryFilter && categoryFilter !== 'all'
      ? facts.filter((f) => f.category === categoryFilter)
      : facts;
  return filtered.map((fact) => countyFactToPromptItem(fact, facts));
}

/**
 * Combines the facts bundled with the app and the copy saved in the database.
 *
 * The bundled file is the source of truth for wording, so a corrected question
 * reaches players even when the database was seeded with an older version.
 * The database stays the source of truth for review status: if the wording of a
 * fact changed, it goes back to "not reviewed"; otherwise the saved review is kept.
 * Facts that exist only in the database are kept as they are.
 */
export function mergeStoredCountyFacts(
  bundled: CountyFactItem[],
  stored: CountyFactItem[] | undefined
): CountyFactItem[] {
  if (!stored || stored.length === 0) return bundled.map((f) => ({ ...f }));
  const storedById = new Map(stored.map((f) => [f.id, f]));
  const bundledIds = new Set(bundled.map((f) => f.id));
  const merged: CountyFactItem[] = bundled.map((fact) => {
    const saved = storedById.get(fact.id);
    if (!saved) return { ...fact };
    const wordingChanged =
      saved.questionPrompt !== fact.questionPrompt ||
      saved.answer !== fact.answer ||
      saved.answerGroup !== fact.answerGroup;
    return {
      ...fact,
      reviewed: wordingChanged ? false : saved.reviewed,
      reviewerNote: wordingChanged ? fact.reviewerNote : saved.reviewerNote ?? fact.reviewerNote,
    };
  });
  for (const saved of stored) {
    if (!bundledIds.has(saved.id)) merged.push(saved);
  }
  return merged;
}
