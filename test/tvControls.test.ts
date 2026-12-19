/**
 * TV host screen controls: which key does what, and when it must be ignored.
 *   npm test
 */
import {
  directionForKey,
  ignoreKeysForMs,
  isBackKey,
  isNextKey,
  isPauseKey,
  pickSpatialTarget,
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
ok(primaryActionHint('SCOREBOARD') === 'OK or Space', 'standings show the hint');
ok(primaryActionHint('GAME_OVER') === null, 'game over shows no hint');

section('3. question screens ignore early key presses');
ok(ignoreKeysForMs('QUESTION_ACTIVE') >= 2400, 'question waits out the 2.4 s round intro');
ok(ignoreKeysForMs('BLUFF_WRITE') >= 2400, 'bluff writing waits out the intro');
ok(ignoreKeysForMs('SCOREBOARD') < 1000, 'standings respond quickly');

section('4. which keys count as "next"');
for (const k of [' ', 'Enter', 'PageDown', 'n', 'N', 'MediaTrackNext']) {
  ok(isNextKey(key({ key: k })) === true, `"${k === ' ' ? 'Space' : k}" moves on`);
}
for (const k of ['a', 'ArrowLeft', 'ArrowRight', 'Escape', 'Tab', 'm']) {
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
ok(isNextKey(key({ targetTag: 'BUTTON', key: 'PageDown' })) === true, 'a clicker\'s Page Down still works with a button focused');

section('5b. the remote: direction pad, Back and pause');
ok(directionForKey(key({ key: 'ArrowUp' })) === 'up', 'up arrow points up');
ok(directionForKey(key({ key: 'ArrowDown' })) === 'down', 'down arrow points down');
ok(directionForKey(key({ key: 'ArrowLeft' })) === 'left', 'left arrow points left');
ok(directionForKey(key({ key: 'ArrowRight', targetTag: 'BUTTON' })) === 'right', 'right arrow moves on from a button');
ok(directionForKey(key({ key: 'ArrowRight', targetTag: 'SELECT' })) === null, 'a dropdown keeps its own arrows');
ok(directionForKey(key({ key: 'ArrowLeft', targetTag: 'INPUT' })) === null, 'a text box keeps its own arrows');
ok(directionForKey(key({ key: ' ' })) === null, 'Space is not a direction');
for (const k of ['Escape', 'GoBack', 'BrowserBack', 'Backspace']) {
  ok(isBackKey(key({ key: k })) === true, `"${k}" counts as Back`);
}
ok(isBackKey(key({ key: 'Backspace', targetTag: 'INPUT' })) === false, 'Backspace while typing deletes text, it is not Back');
ok(isPauseKey(key({ key: 'p' })) && isPauseKey(key({ key: 'MediaPlayPause' })), 'P and play/pause pause the timer');
ok(isPauseKey(key({ key: 'p', targetTag: 'INPUT' })) === false, 'typing a p never pauses');

section('5c. the highlight moves to the nearest button that way');
{
  // A row of three buttons, and one button underneath the middle one.
  const left = { left: 0, top: 0, width: 100, height: 40 };
  const middle = { left: 150, top: 0, width: 100, height: 40 };
  const right = { left: 300, top: 0, width: 100, height: 40 };
  const below = { left: 160, top: 120, width: 80, height: 40 };
  const all = [left, middle, right, below];
  ok(pickSpatialTarget(middle, all, 'right') === 2, 'right from the middle goes to the right button');
  ok(pickSpatialTarget(middle, all, 'left') === 0, 'left from the middle goes to the left button');
  ok(pickSpatialTarget(middle, all, 'down') === 3, 'down from the middle goes to the button below');
  ok(pickSpatialTarget(below, all, 'up') === 1, 'up from below goes back to the button straight above');
  ok(pickSpatialTarget(right, all, 'right') === -1, 'nothing further right: the highlight stays put');
  ok(pickSpatialTarget(left, all, 'up') === -1, 'nothing above: the highlight stays put');
  // Down from the left button: the button below is nearer than anything on the same row.
  ok(pickSpatialTarget(left, all, 'down') === 3, 'down from the left still finds the only button below');
  // Prefer a button in the same row over a slightly nearer one that is far off to the side.
  const sameRowFar = { left: 400, top: 0, width: 100, height: 40 };
  const offRowNear = { left: 260, top: 300, width: 100, height: 40 };
  ok(pickSpatialTarget(middle, [sameRowFar, offRowNear], 'right') === 0, 'right keeps to the same row');
  ok(pickSpatialTarget(middle, [], 'down') === -1, 'no buttons at all is handled');
  // At the end of a row, right must not jump to a button up in the top bar.
  const rowEnd = { left: 300, top: 500, width: 100, height: 40 };
  const topBarIcon = { left: 600, top: 0, width: 40, height: 40 };
  ok(pickSpatialTarget(rowEnd, [topBarIcon], 'right') === -1, 'right at the end of a row stays put');
  // Up and down may drift sideways to reach the next row when nothing is straight above.
  const offsetAbove = { left: 600, top: 300, width: 100, height: 40 };
  ok(pickSpatialTarget(rowEnd, [offsetAbove], 'up') === 0, 'up still reaches a row above that is off to the side');
}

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
