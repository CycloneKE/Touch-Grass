/**
 * Phone controller logic: round outcome wording, countdown maths, standings window.
 *   npm test
 */
import {
  myRoundOutcome,
  optionLetter,
  secondsLeft,
  standingsWindow,
  timerFraction,
} from '../src/lib/phoneHelpers.ts';
import { getUiCopy } from '../src/lib/uiCopy.ts';
import {
  ALL_EAST_AFRICAN_NICKNAMES,
  MAX_NICKNAME_LENGTH,
  generateEastAfricanNickname,
} from '../src/lib/nicknameGenerator.ts';
import type { RoundRevealSummary } from '../src/shared/types.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

const reveal = (winners: RoundRevealSummary['winners']): RoundRevealSummary => ({
  correctAnswer: 'Nairobi',
  culturalNote: '',
  winners,
});

section('Round outcome');
{
  const r = reveal([{ playerId: 'p1', name: 'Wanjiku', points: 200, reason: 'Spot on!' }]);
  const a = myRoundOutcome(r, 'p1', 200);
  ok(a.kind === 'scored' && a.points === 200 && a.reason === 'Spot on!', 'a winner sees points and the reason');
  ok(myRoundOutcome(r, 'p2', 0).kind === 'none', 'a player who did not score gets "none"');
  ok(myRoundOutcome(null, 'p1', 0).kind === 'none', 'no reveal yet means "none"');
  const b = myRoundOutcome(reveal([]), 'p1', 150);
  ok(b.kind === 'scored' && b.points === 150 && b.reason === '', 'points without a winner entry still count, with no reason');
  const c = myRoundOutcome(reveal([{ playerId: 'p1', name: 'W', points: 90, reason: 'Fooled Amina' }]), 'p1', 0);
  ok(c.kind === 'scored' && c.points === 90, 'the winner entry is used when the points change is not yet in');
}

section('Countdown');
{
  ok(secondsLeft(null, 1000) === 0, 'no timer reads 0 seconds');
  ok(secondsLeft(11_000, 1_000) === 10, '10 seconds left');
  ok(secondsLeft(10_100, 10_000) === 1, 'a partial second rounds up, never showing 0 while time remains');
  ok(secondsLeft(5_000, 9_000) === 0, 'a finished timer never goes negative');
  ok(timerFraction(null, 20_000, 0) === 0, 'no timer is an empty bar');
  ok(timerFraction(20_000, 20_000, 0) === 1, 'a full timer is a full bar');
  ok(timerFraction(10_000, 20_000, 0) === 0.5, 'half the time left is half a bar');
  ok(timerFraction(5_000, 20_000, 9_000) === 0, 'an expired timer is an empty bar');
  ok(timerFraction(30_000, 20_000, 0) === 1, 'the bar never exceeds full');
  ok(timerFraction(10_000, 0, 0) === 0, 'a zero duration cannot divide by zero');
}

section('Standings window');
{
  const mk = (id: string, score: number) => ({ id, score });
  const eight = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id, i) => mk(id, 800 - i * 100));
  const w1 = standingsWindow(eight, 'b');
  ok(w1.top.length === 5 && w1.me === null, 'a player in the top 5 appears once, with no extra row');
  const w2 = standingsWindow(eight, 'g');
  ok(w2.top.length === 5 && w2.me?.player.id === 'g' && w2.me.rank === 7, 'a player further down gets their own row with the right rank');
  const tied = standingsWindow([mk('x', 100), mk('y', 100), mk('z', 50)], 'z');
  ok(tied.top.map((r) => r.rank).join(',') === '1,1,3', 'ties share a rank');
  ok(standingsWindow([], 'a').top.length === 0 && standingsWindow([], 'a').me === null, 'an empty room is handled');
  ok(standingsWindow([mk('a', 10)], 'nobody').me === null, 'an unknown player id is handled');
}

section('Option letters');
{
  ok(optionLetter(0) === 'A' && optionLetter(3) === 'D', 'options are lettered A to D');
}

section('Bilingual UI copy');
{
  const en = getUiCopy('english');
  const sw = getUiCopy('swahili');
  ok(en.lang === 'english' && sw.lang === 'swahili', 'returns correct language key');
  ok(en.lockedTitle !== sw.lockedTitle, 'english and swahili lock-in titles differ');
  ok(/\bskip\b/i.test(en.skipPromptZeroPenalty), 'english skip text matches skip pattern');
  ok(/\bruka\b/i.test(sw.skipPromptZeroPenalty), 'swahili skip text matches Ruka pattern');
  ok(/\bskip\b|\bruka\b/i.test(sw.fallbackIcebreakerOptions[1]), 'swahili fallback skip option matches Ruka');
}

section('East African nickname generator');
{
  ok(ALL_EAST_AFRICAN_NICKNAMES.length >= 40, 'provides a rich pool of Sheng and pop-culture combos');
  ok(
    ALL_EAST_AFRICAN_NICKNAMES.every(
      (n) => n.trim().length > 0 && n.length <= MAX_NICKNAME_LENGTH
    ),
    'every generated team nickname fits inside the 18-character room limit'
  );
  const first = generateEastAfricanNickname({ random: () => 0 });
  const second = generateEastAfricanNickname({ exclude: [first], random: () => 0 });
  ok(first !== second, 'exclude list prevents repeating the currently shown nickname');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
