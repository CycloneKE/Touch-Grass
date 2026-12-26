/**
 * TV host screen controls: which key does what, and when it must be ignored.
 *   npm test
 */
import {
  DpadPointerDetector,
  directionForKey,
  ignoreKeysForMs,
  isBackKey,
  isNextKey,
  isPauseKey,
  isTvUserAgent,
  isUntouchableAndroid,
  pickNearestToPoint,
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
ok(directionForKey(key({ key: 'ArrowRight', targetTag: 'SELECT' })) === 'right', 'a dropdown does not trap the highlight');
ok(directionForKey(key({ key: 'ArrowLeft', targetTag: 'INPUT' })) === null, 'left and right still move the typing cursor');
ok(directionForKey(key({ key: 'ArrowDown', targetTag: 'INPUT' })) === 'down', 'down leaves a text box');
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

{
  // A narrow button, a full-width button just below it, and one straight below but far away.
  const narrow = { left: 900, top: 0, width: 100, height: 40 };
  const wide = { left: 0, top: 60, width: 1000, height: 40 };
  const farBelow = { left: 900, top: 400, width: 100, height: 40 };
  ok(pickSpatialTarget(narrow, [farBelow, wide], 'down') === 1, 'a wide button just below is not skipped');
  // Two buttons on one row with slightly different heights.
  const tall = { left: 200, top: -5, width: 100, height: 60 };
  ok(pickSpatialTarget({ left: 0, top: 0, width: 100, height: 40 }, [tall], 'down') === -1, 'a neighbour on the same row is not "below"');
}

section('5d. TV browsers that draw their own pointer');
{
  const start = { left: 100, top: 100, width: 200, height: 50 };
  const exit = { left: 100, top: 400, width: 200, height: 50 };
  const inner = { left: 120, top: 110, width: 40, height: 20 };
  ok(pickNearestToPoint(350, 180, [start, exit], 300) === 0, 'the nearest button is picked without touching it');
  ok(pickNearestToPoint(130, 120, [start, inner], 300) === 1, 'inside two buttons, the smaller one wins');
  ok(pickNearestToPoint(1500, 900, [start, exit], 300) === -1, 'nothing is picked when every button is far away');

  const pad = new DpadPointerDetector();
  for (let i = 0; i < 8; i++) pad.push(12, 0);
  ok(!pad.detected, 'one straight run is not enough');
  for (let i = 0; i < 8; i++) pad.push(0, 12);
  ok(pad.detected, 'straight across then straight down is a direction pad');
  ok(!pad.movedByHand, 'a direction pad has not moved by hand');
  const mouse = new DpadPointerDetector();
  for (let i = 0; i < 60; i++) mouse.push(5, i % 6 === 0 ? 1 : 0);
  ok(!mouse.detected, 'a hand on a mouse is not');
  ok(mouse.movedByHand, 'and it shows it was moved by hand');
  for (let i = 0; i < 5; i++) pad.push(3, 4);
  ok(pad.looksLikeMouse && !pad.detected, 'slanted movement switches it off again');

  ok(isTvUserAgent('Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 Chrome/94 TV Safari/537.36'), 'Samsung TV');
  ok(isTvUserAgent('Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/108 Safari/537.36'), 'LG TV');
  ok(isTvUserAgent('Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 Silk/120 Safari/537.36'), 'Fire TV');
  const box = 'Mozilla/5.0 (Linux; Android 11; QM163E) AppleWebKit/537.36 Chrome/120 Safari/537.36';
  ok(isUntouchableAndroid(box, 0), 'an Android screen with no touch is a TV');
  ok(!isUntouchableAndroid(box, 5), 'a tablet is not');
  ok(!isTvUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36'), 'a laptop is not a TV');
  ok(!isTvUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36'), 'a phone is not a TV');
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
