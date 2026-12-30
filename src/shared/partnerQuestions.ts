/**
 * Couples: in Guess my answer, This or that and Head to head each partner has a question of
 * their own (PromptItem.twin). This is what both screens say once those questions are over.
 */
import { formatPromptAnswer, formatPromptCulturalNote, formatPromptText } from './promptText.ts';
import { normalizeLanguageMix, type LanguageMix, type PartnerReveal, type PromptItem, type RoundRevealSummary } from './types.ts';

export function describePartner(input: {
  playerId: string;
  name: string;
  prompt: PromptItem;
  /** This partner's choices as they saw them, and which one is right. */
  options: string[];
  correctIndex: number;
  answer: { optionIndex?: number; skipped?: boolean } | undefined;
  tallies: RoundRevealSummary['voteTallies'];
  mix: LanguageMix;
}): PartnerReveal {
  const { playerId, name, prompt, options, answer, mix } = input;
  const sw = normalizeLanguageMix(mix) === 'swahili';
  const chosen = answer && !answer.skipped ? options[answer.optionIndex ?? -1] : undefined;
  const base = { playerId, name, question: formatPromptText(prompt, mix), note: formatPromptCulturalNote(prompt, mix) };
  if (prompt.format === 'icebreaker') {
    // No tally means one of them skipped, and then the other one's answer stays private.
    const tally = input.tallies?.find((t) => t.chooserId === playerId);
    return { ...base, answer: tally ? chosen ?? '' : '', detail: tally?.detail ?? '', right: Boolean(tally?.isWinner) };
  }
  const right = chosen !== undefined && answer?.optionIndex === input.correctIndex;
  return {
    ...base,
    answer: formatPromptAnswer(prompt, mix),
    right,
    detail: right
      ? sw ? `${name} amepata` : `${name} got it`
      : chosen
        ? sw ? `${name} alisema: ${chosen}` : `${name} said: ${chosen}`
        : sw ? `${name} hakujibu` : `${name} did not answer`,
  };
}

/** Head to head with a question each: who got theirs. */
export function partnerHeadline(partners: PartnerReveal[], sw: boolean): string {
  const right = partners.filter((p) => p.right);
  if (right.length === 0) return sw ? 'Hakuna aliyepata' : 'Neither of you got it';
  if (right.length === partners.length) return sw ? 'Mmepata nyote wawili!' : 'You both got it!';
  return sw ? `${right[0].name} amepata` : `${right[0].name} got it`;
}
