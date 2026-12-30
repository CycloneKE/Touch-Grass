/**
 * The right answer must not stand out from the wrong ones, in English or Kiswahili.
 *   npm test
 */
import { evenBrackets, findAnswerHints } from '../src/shared/answerHints.ts';
import { buildCountyClashPrompts } from '../src/shared/countyFacts.ts';
import { CURATED_DECK, formatPromptOptions, formatPromptText } from '../src/shared/decks.ts';
import { EXTRA_DECKS } from '../src/shared/extraDecks.ts';
import { MUSIC_CATALOG, songToPromptItem } from '../src/shared/musicCatalog.ts';
import { PUB_NOSTALGIA_DECK } from '../src/shared/pubNostalgiaDeck.ts';
import { SPORTS_CLASSICS_DECK } from '../src/shared/sportsDeck.ts';
import { TWIST_DECK } from '../src/shared/twistDeck.ts';
import type { PromptItem } from '../src/shared/types.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, name: string) {
  if (cond) passed++;
  else failed++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
}

/** Repeating the name is the trick itself: Kenya's highest mountain really is Mount Kenya. */
const ON_PURPOSE = new Set(['tw-trap-1']);

console.log('\n1. The check catches what players reported');
const iliki = 'What is the English name for "iliki"?';
ok(findAnswerHints(iliki, ['Cardamom', 'Cloves (Karafuu)', 'Cinnamon (Mdalasini)', 'Cumin (Binzari)'], 0).length > 0, 'the iliki question as players saw it is refused');
ok(findAnswerHints(iliki, ['Cardamom (Iliki)', 'Cloves (Karafuu)', 'Cinnamon (Mdalasini)', 'Cumin (Binzari)'], 0).length > 0, 'translating every choice is refused too');
ok(findAnswerHints(iliki, ['Cardamom', 'Cloves', 'Cinnamon', 'Cumin'], 0).length === 0, 'plain choices are allowed');
ok(evenBrackets(['Cardamom', 'Cloves (Karafuu)', 'Cumin (Binzari)']).join() === 'Cardamom,Cloves,Cumin', 'uneven brackets are removed from AI questions');
ok(evenBrackets(['Fiji (30)', 'Samoa (26)']).join() === 'Fiji (30),Samoa (26)', 'even brackets are kept');

console.log('\n2. No question gives its answer away');
const items = [
  ...CURATED_DECK,
  ...PUB_NOSTALGIA_DECK,
  ...SPORTS_CLASSICS_DECK,
  ...TWIST_DECK,
  ...EXTRA_DECKS,
  ...MUSIC_CATALOG.map(songToPromptItem),
  ...buildCountyClashPrompts(),
] as PromptItem[];
const checked = items
  .flatMap((q) => (q.twin ? [q, q.twin as PromptItem] : [q]))
  .filter((q) => q.format !== 'icebreaker' && (q.options?.length ?? 0) > 2 && !ON_PURPOSE.has(q.id));
ok(checked.length > 1000, `${checked.length} questions with a right answer were found`);
for (const lang of ['english', 'swahili'] as const) {
  const bad = checked.flatMap((q) => {
    const hints = findAnswerHints(formatPromptText(q, lang), formatPromptOptions(q, lang)!, q.correctIndex ?? 0);
    // A puzzle has to name the people and things it offers as choices.
    const real = q.format === 'think_twice' ? hints.filter((h) => !h.includes('repeats')) : hints;
    return real.map((h) => `\n    ${q.id}: ${h}`);
  });
  ok(bad.length === 0, `${lang}: the right answer never stands out${bad.join('')}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
