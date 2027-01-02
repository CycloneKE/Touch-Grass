import { useEffect, useState } from 'react';
import type { QuestionCounts } from '../shared/onePhone';
import type { DifficultyPreference, RoundFormat } from '../shared/types';

let questionCounts: QuestionCounts | null = null;

/** How many questions each category has. Null until the server has said. */
export function useQuestionCounts(): QuestionCounts | null {
  const [counts, setCounts] = useState(questionCounts);
  useEffect(() => {
    if (questionCounts) return;
    fetch('/api/question-counts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setCounts((questionCounts = data)))
      .catch(() => {});
  }, []);
  return counts;
}

/** How many questions the chosen categories hold. Easy games never deal the hard ones. */
export function questionsIn(counts: QuestionCounts | null, formats: RoundFormat[], difficulty: DifficultyPreference): number {
  if (!counts) return Infinity;
  return formats.reduce((sum, f) => sum + (counts[f]?.[difficulty === 'easy' ? 'easy' : 'all'] ?? 0), 0);
}
