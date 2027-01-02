/**
 * Difficulty setting and question quality.
 *   npm test
 *
 * Checks that Easy, Mixed and Hard really deal different questions, and that new
 * questions do not give their own answers away.
 */
import { buildCuratedDeck, isEverydaySlang } from '../src/shared/decks.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { GROUP_ICEBREAKERS } from '../src/shared/hardDeck.ts';
import { DifficultyPreference, PromptItem, normalizeDifficulty } from '../src/shared/types.ts';
import { EXTRA_DECKS } from '../src/shared/extraDecks.ts';
import { GameEngine } from '../src/server/gameEngine.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, name: string) {
  if (cond) passed++;
  else failed++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
}

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w.length > 3);

/** Words that are in the question and in the right answer, but in no wrong answer. */
function leakedWords(prompt: string, options: string[], correct: number): string[] {
  const asked = new Set(words(prompt));
  const wrong = new Set(options.filter((_, i) => i !== correct).flatMap(words));
  return words(options[correct]).filter((w) => asked.has(w) && !wrong.has(w));
}

function standsOut(options: string[], correct: number): boolean {
  const longestWrong = Math.max(...options.filter((_, i) => i !== correct).map((o) => o.length));
  return options[correct].length > longestWrong * 1.35 && options[correct].length - longestWrong >= 8;
}

console.log('\n1. New questions do not give themselves away');
for (const q of EXTRA_DECKS.filter((x) => x.format !== 'icebreaker' && (x.options?.length ?? 0) === 4)) {
  const i = q.correctIndex!;
  const versions: [string, string, string[]][] = [
    ['English', q.englishPrompt ?? q.prompt, q.options!],
    ['Kiswahili', q.swahiliPrompt ?? '', q.swahiliOptions ?? []],
  ];
  const problems = versions.flatMap(([lang, prompt, options]) => {
    if (!prompt || options.length !== 4) return [`${lang} is missing`];
    // A puzzle hides its answer in plain sight on purpose.
    const leaks = q.format === 'think_twice' ? [] : leakedWords(prompt, options, i);
    return [
      ...(leaks.length ? [`${lang} question contains "${leaks.join(', ')}"`] : []),
      ...(standsOut(options, i) ? [`${lang} right answer is much longer than the rest`] : []),
      ...(new Set(options).size !== 4 ? [`${lang} options repeat`] : []),
    ];
  });
  ok(problems.length === 0, `${q.id} ${problems.join('; ')}`.trim());
}
ok(EXTRA_DECKS.every((q) => q.reviewed === false && !!q.reviewerNote), 'every new card waits for a human check and says why');
ok(GROUP_ICEBREAKERS.length === 12, 'twelve group icebreakers');
const allIds = getPackPrompts('all_star').map((q) => q.id);
ok(new Set(allIds).size === allIds.length, 'no two questions share an id');

console.log('\n2. The setting changes what is dealt');
function deal(difficulty: DifficultyPreference, energy: 'chill' | 'lit' | 'savage', games = 240): PromptItem[][] {
  return Array.from({ length: games }, () =>
    buildCuratedDeck({ mode: 'squad', occasion: 'pub', energy, totalRounds: 7, spiceEnabled: false, difficulty })
  );
}
const share = (decks: PromptItem[][], tier: PromptItem['tier']) => {
  const quiz = decks.flat().filter((q) => q.format !== 'icebreaker');
  return quiz.filter((q) => q.tier === tier).length / quiz.length;
};
for (const energy of ['chill', 'lit', 'savage'] as const) {
  const easy = deal('easy', energy);
  const mixed = deal('mixed', energy);
  const hard = deal('hard', energy);
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  ok([...easy, ...mixed, ...hard].every((d) => d.length === 7), `${energy}: every game has 7 rounds`);
  ok(
    share(easy, 'ngumu') < 0.05 && share(easy, 'rahisi') > 0.5,
    `${energy}: Easy is ${pct(share(easy, 'rahisi'))} easy, ${pct(share(easy, 'ngumu'))} hard`
  );
  ok(
    share(hard, 'rahisi') < 0.05 && share(hard, 'ngumu') > 0.5,
    `${energy}: Hard is ${pct(share(hard, 'rahisi'))} easy, ${pct(share(hard, 'ngumu'))} hard`
  );
  const m = share(mixed, 'ngumu');
  ok(m > share(easy, 'ngumu') && m < share(hard, 'ngumu'), `${energy}: Mixed is ${pct(share(mixed, 'rahisi'))} easy, ${pct(m)} hard`);
  ok(mixed.every((d) => d.some((q) => q.tier === 'rahisi' && q.format !== 'icebreaker')), `${energy}: every Mixed game has an easy question`);
}

console.log('\n3. Mixed games climb');
{
  const rank = { rahisi: 0, kati: 1, ngumu: 2 };
  const decks = deal('mixed', 'lit', 200).map((d) => d.filter((q) => q.format !== 'icebreaker'));
  const avg = (qs: PromptItem[]) => qs.reduce((n, q) => n + rank[q.tier], 0) / qs.length;
  ok(avg(decks.flatMap((d) => d.slice(-2))) > avg(decks.flatMap((d) => d.slice(0, 2))) + 0.5, 'the last two questions are clearly harder than the first two');
}

console.log('\n4. A game moves through moods');
{
  const decks = deal('mixed', 'lit', 200);
  ok(decks.every((d) => d.some((q) => q.mood === 'moving' || q.mood === 'proud')), 'every game has a moving or proud question');
  ok(decks.every((d) => d.some((q) => q.mood === 'funny')), 'every game has a funny question');
  const moods = new Set(EXTRA_DECKS.filter((q) => q.format === 'roots').map((q) => q.tier));
  ok(moods.size === 3, 'Where We Come From has easy, medium and hard questions');
  const roots = decks.filter((d) => d.some((q) => q.format === 'roots')).length;
  // Twenty categories share a seven-question game, so each one appears in roughly one game in six.
  ok(roots > 15, `Where We Come From turns up in ordinary games (${roots} of 200)`);
}

console.log('\n5. Every round runs deep');
{
  const everything = getPackPrompts('all_star');
  const count = (format: string) => everything.filter((q) => q.format === format).length;
  ok(count('kitendawili') >= 50, `${count('kitendawili')} riddles and proverbs`);
  ok(count('sheng_bluff') >= 72, `${count('sheng_bluff')} slang questions`);
  ok(count('county_clash') >= 265, `${count('county_clash')} county questions`);
  ok(count('music_history') >= 59, `${count('music_history')} music history questions`);
  const deepest: Array<[string, number]> = [
    ['matatu_madness', 29], ['mama_mboga', 28], ['bluff_facts', 34], ['kcpe_revenge', 50],
    ['roots', 55], ['think_twice', 38], ['icebreaker', 46], ['una_uhakika', 73], ['sports', 28],
  ];
  for (const [format, least] of deepest) ok(count(format) >= least, `${count(format)} ${format} questions`);
  const storyIds = EXTRA_DECKS.filter((q) => q.format === 'county_clash').map((q) => q.id);
  const countyPack = new Set(getPackPrompts('county_clash_47').map((q) => q.id));
  ok(storyIds.every((id) => countyPack.has(id)), 'the counties pack includes the county stories');
  const hidden = EXTRA_DECKS.filter((q) => q.format === 'sheng_bluff' && !isEverydaySlang(q));
  ok(hidden.length === 0, `every new slang card can be dealt ${hidden.map((q) => q.id)}`.trim());
  // A photo of the wrong county, or of the answer, must never appear on these.
  ok(EXTRA_DECKS.filter((q) => q.format === 'county_clash').every((q) => !q.countyName), 'county stories show no county photo');
}

console.log('\n6. A bad setting falls back safely');
ok(normalizeDifficulty('hard') === 'hard' && normalizeDifficulty('impossible') === 'mixed' && normalizeDifficulty(undefined) === 'mixed', 'unknown values become Mixed');

{
  const engine: any = new GameEngine();
  const base = { mode: 'squad', occasion: 'pub', energy: 'lit', languageMix: 'english', totalRounds: 7 };
  const hardRoom = engine.rooms.get(engine.createRoom({ ...base, difficulty: 'hard' }).code);
  const plainRoom = engine.rooms.get(engine.createRoom(base).code);
  ok(hardRoom.difficulty === 'hard' && plainRoom.difficulty === 'mixed', 'the server keeps the chosen setting and defaults to Mixed');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
