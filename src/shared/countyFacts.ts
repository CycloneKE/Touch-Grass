import { COUNTY_FACTS_PART_1 } from './countyFactsPart1';
import { COUNTY_FACTS_PART_2 } from './countyFactsPart2';
import type { CountyFactCategory, CountyFactItem, PromptItem } from './types';

export const COUNTY_FACTS: CountyFactItem[] = [
  ...COUNTY_FACTS_PART_1,
  ...COUNTY_FACTS_PART_2,
];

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

  const confidence = (fact as Partial<CountyFactItem>).confidence;
  const tier: PromptItem['tier'] =
    confidence === 'medium'
      ? 'ngumu'
      : fact.countyCode === '001' || fact.countyCode === '047' || fact.category === 'Tourism'
      ? 'rahisi'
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
    prompt: fact.questionPrompt,
    options,
    correctIndex: 0,
    answer: `${fact.answer} (${fact.county} · ${fact.countyCode})`,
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
