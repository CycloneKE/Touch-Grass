/**
 * The short cheers on the TV and phones, such as "3 in a row", and the logo's shared shapes.
 *   npm test
 */
import { readFileSync } from 'node:fs';
import { namedMomentText, scoreMoments, scoreMomentText } from '../src/lib/scoreMoments';
import { SYMBOL } from '../src/shared/brandSymbol';

let passed = 0;
let failed = 0;
function ok(cond: boolean, name: string) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`  FAIL: ${name}`);
  }
}

const player = (id: string, streak = 0) => ({ id, name: id.toUpperCase(), streak });
const won = (playerId: string) => ({ playerId, name: playerId, points: 100, reason: 'Correct' });
const fake = (authorId: string, voterIds: string[], isReal = false) => ({
  id: `f-${authorId}`,
  text: 'x',
  authorId,
  authorName: authorId,
  isReal,
  voterIds,
});

ok(scoreMoments(null, [player('a', 3)]).length === 0, 'nothing before an answer is shown');
ok(scoreMoments({ winners: [won('a')] }, [player('a', 2)]).length === 0, 'two in a row is not cheered');
ok(scoreMoments({ winners: [won('a')] }, [player('a', 3)])[0]?.count === 3, 'three in a row is cheered');
ok(scoreMoments({ winners: [won('a')] }, [player('a', 4)]).length === 0, 'but not every question after it');
ok(scoreMoments({ winners: [won('b')] }, [player('a', 3), player('b', 1)]).length === 0, 'a skipped question does not repeat an old streak');
ok(scoreMoments({ winners: [], bluffOptions: [fake('a', ['b'])] }, [player('a')]).length === 0, 'fooling one person is not cheered');
{
  const m = scoreMoments(
    { winners: [won('a'), won('d')], bluffOptions: [fake('a', ['b', 'c', 'a']), fake('real', ['d'], true)] },
    [player('a'), player('b'), player('c'), player('d', 3)]
  );
  ok(m.length === 2 && m[0].kind === 'streak' && m[1].kind === 'fooled', 'the biggest comes first');
  ok(m[1].count === 2, 'a vote for your own fake is not counted');
  ok(scoreMomentText(m[1], false) === 'Fooled 2 people', 'on the phone');
  ok(namedMomentText(m[1], false) === 'A fooled 2 people' && namedMomentText(m[0], false) === 'D: 3 in a row', 'the TV says who');
}

for (const file of ['public/icon.svg', 'docs/share-images.html']) {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  ok(
    SYMBOL.blades.every((b) => text.includes(b.d) && text.includes(b.colour)) && text.includes(SYMBOL.sun.colour),
    `${file} shows the same logo as the game`
  );
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
