/**
 * TV host screen controls: which key does what, and when it must be ignored.
 *   npm test
 */
import {
  ignoreKeysForMs,
  isNextKey,
  primaryActionForPhase,
  primaryActionHint,
  rankByScore,
  scoreBarPercent,
  type TvKeyInfo,
} from '../src/lib/tvControls.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

const key = (over: Partial<TvKeyInfo>): TvKeyInfo => ({
  key: ' ',
  repeat: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  targetTag: '',
  targetEditable: false,
  ...over,
});

section('1. each screen maps to the right action');
ok(primaryActionForPhase('LOBBY', 0) === null, 'lobby with nobody in it does nothing');
ok(primaryActionForPhase('LOBBY', 1) === 'start_game', 'lobby with a player starts the game');
ok(primaryActionForPhase('TEGA_RITUAL', 3) === 'open_riddle', 'riddle call opens the riddle');
ok(primaryActionForPhase('BLUFF_WRITE', 3) === 'skip_prompt', 'bluff writing skips to voting');
ok(primaryActionForPhase('QUESTION_ACTIVE', 3) === 'skip_prompt', 'question reveals early');
ok(primaryActionForPhase('ROUND_REVEAL', 3) === 'next_step', 'reveal goes to standings');
ok(primaryActionForPhase('SCOREBOARD', 3) === 'next_step', 'standings launch the next round');
ok(primaryActionForPhase('GAME_OVER', 3) === null, 'game over has no key action (Play Again stays a click)');

section('2. hints only show where a key does something');
ok(primaryActionHint('SCOREBOARD') === 'Space or →', 'standings show the hint');
ok(primaryActionHint('GAME_OVER') === null, 'game over shows no hint');

section('3. question screens ignore early key presses');
ok(ignoreKeysForMs('QUESTION_ACTIVE') >= 2400, 'question waits out the 2.4 s round intro');
ok(ignoreKeysForMs('BLUFF_WRITE') >= 2400, 'bluff writing waits out the intro');
ok(ignoreKeysForMs('SCOREBOARD') < 1000, 'standings respond quickly');

section('4. which keys count as "next"');
for (const k of [' ', 'Enter', 'ArrowRight', 'PageDown', 'n', 'N']) {
  ok(isNextKey(key({ key: k })) === true, `"${k === ' ' ? 'Space' : k}" moves on`);
}
for (const k of ['a', 'ArrowLeft', 'Escape', 'Tab', 'm']) {
  ok(isNextKey(key({ key: k })) === false, `"${k}" does not move on`);
}
ok(isNextKey(key({ repeat: true })) === false, 'a held-down key does not skip several screens');
ok(isNextKey(key({ ctrlKey: true })) === false, 'Ctrl+Space is left alone');
ok(isNextKey(key({ metaKey: true, key: 'n' })) === false, 'Cmd+N (new window) is left alone');

section('5. typing and focused buttons are respected');
ok(isNextKey(key({ targetTag: 'INPUT' })) === false, 'typing in a text box never skips');
ok(isNextKey(key({ targetTag: 'TEXTAREA', key: 'n' })) === false, 'typing an n in a text area never skips');
ok(isNextKey(key({ targetTag: 'SELECT', key: 'ArrowRight' })) === false, 'a dropdown keeps its arrow keys');
ok(isNextKey(key({ targetEditable: true })) === false, 'editable content never skips');
ok(isNextKey(key({ targetTag: 'BUTTON', key: ' ' })) === false, 'Space on a focused button is left to the button');
ok(isNextKey(key({ targetTag: 'BUTTON', key: 'Enter' })) === false, 'Enter on a focused button is left to the button');
ok(isNextKey(key({ targetTag: 'BUTTON', key: 'ArrowRight' })) === true, 'the right arrow still works with a button focused');

section('6. ranking and score bars');
{
  const players = [
    { name: 'A', score: 100 },
    { name: 'B', score: 300 },
    { name: 'C', score: 300 },
    { name: 'D', score: 0 },
  ];
  const ranked = rankByScore(players);
  ok(ranked.map((r) => r.player.name).join('') === 'BCAD', 'sorted from highest to lowest score');
  ok(ranked.map((r) => r.rank).join(',') === '1,1,3,4', 'tied scores share a rank, the next rank skips');
  ok(players[0].name === 'A', 'the original list is not reordered');
  ok(rankByScore([]).length === 0, 'an empty room ranks nobody');
}
ok(scoreBarPercent(300, 300) === 100, 'the leader fills the bar');
ok(scoreBarPercent(150, 300) === 50, 'half the top score is half the bar');
ok(scoreBarPercent(0, 300) === 6, 'a zero score still shows a sliver');
ok(scoreBarPercent(0, 0) === 6, 'everyone on zero does not divide by zero');
ok(scoreBarPercent(900, 300) === 100, 'the bar never overflows');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
