/**
 * Regression: an answer must not be lost, or shown as counted, because a phone reconnected,
 * and a pause must stay on its own question and cost nobody speed points.
 *   npm test
 */
import { GameEngine } from '../src/server/gameEngine.ts';
import { deliveryStatus } from '../src/lib/answerDelivery.ts';
import { LEFT_ROOM_CLOSE_CODE } from '../src/shared/playerNames.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

const engine: any = new GameEngine();
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew;

function fakeSocket() {
  return {
    OPEN: 1, readyState: 1, sent: [] as any[],
    send(raw: string) { this.sent.push(JSON.parse(raw)); },
    close() { this.readyState = 3; },
  } as any;
}
const send = (ws: any, code: string, msg: Record<string, unknown>) =>
  engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));

function game(names: string[], formats = ['county_clash']) {
  const r = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', formats, totalRounds: 5 });
  const room = engine.rooms.get(r.code);
  const host = (type: string) => send(fakeSocket(), r.code, { type, hostSecret: r.hostSecret });
  const join = (msg: Record<string, unknown>) => {
    const ws = fakeSocket();
    send(ws, r.code, { type: 'player:join', ...msg });
    return { ws, ...ws.sent.find((m: any) => m.type === 'player:assigned') };
  };
  const players = names.map((name) => join({ name }));
  host('host:start_game');
  const answer = (p: any, right = true, extra: Record<string, unknown> = {}) =>
    send(p.ws, r.code, {
      type: 'player:submit_answer', playerId: p.playerId, reconnectToken: p.reconnectToken,
      optionIndex: right ? room.shuffledCorrectIndex : (room.shuffledCorrectIndex + 1) % room.shuffledOptions.length, ...extra,
    });
  const view = (p: any) => p.ws.sent.filter((m: any) => m.type === 'room:state').at(-1).state;
  return { room, host, join, players, answer, view, score: (p: any) => room.players.get(p.playerId).score };
}
const drop = (p: any, code?: number) => engine.handleSocketClose(p.ws, code);

section('A phone that dropped a moment ago is waited for');
{
  const g = game(['Mary', 'John']);
  const [mary, john] = g.players;
  drop(mary);
  g.answer(john, false);
  ok(g.room.phase === 'QUESTION_ACTIVE', 'the question stays open');
  const back = g.join({ playerId: mary.playerId, reconnectToken: mary.reconnectToken });
  ok(g.view(back).received.answer === false, 'the phone is told that no answer arrived');
  g.answer(back);
  ok(g.room.phase === 'ROUND_REVEAL' && g.score(mary) > 0, 'the answer counts after coming back');
  ok(g.view(back).received.answer === true, 'the phone is told that the answer arrived');
}

section('A player who has gone does not hold up the room');
{
  const g = game(['Mary', 'John']);
  drop(g.players[0], LEFT_ROOM_CLOSE_CODE);
  g.answer(g.players[1]);
  ok(g.room.phase === 'ROUND_REVEAL', 'pressed leave: not waited for');

  const h = game(['Mary', 'John']);
  h.answer(h.players[1]);
  drop(h.players[0], LEFT_ROOM_CLOSE_CODE);
  ok(h.room.phase === 'ROUND_REVEAL', 'the last one to answer leaves: the round ends');

  const k = game(['Mary', 'John']);
  drop(k.players[0]);
  skew += 61_000;
  k.answer(k.players[1]);
  ok(k.room.phase === 'ROUND_REVEAL', 'gone for over a minute: not waited for');
}

section('Bluff rounds wait as well');
{
  const g = game(['Mary', 'John', 'Kevin'], ['bluff_facts']);
  const [mary, john, kevin] = g.players;
  const bluff = (p: any, text: string) => send(p.ws, g.room.code, { type: 'player:submit_bluff', text });
  ok(g.room.phase === 'BLUFF_WRITE', 'writing');
  drop(mary);
  bluff(john, 'Zebra crossing one');
  bluff(kevin, 'Zebra crossing two');
  ok(g.room.phase === 'BLUFF_WRITE', 'the writing step stays open');
  const back = g.join({ playerId: mary.playerId, reconnectToken: mary.reconnectToken });
  bluff(back, 'Zebra crossing three');
  ok(g.room.phase === 'QUESTION_ACTIVE', 'and ends when the fake answer arrives');
  ok(g.view(back).received.bluff && !g.view(back).received.answer, 'the vote is still to come');
}

section('An answer held up on its way counts only for its own question');
{
  const g = game(['Mary', 'John']);
  g.answer(g.players[0], true, { promptId: 'some-earlier-question' });
  ok(!g.room.submissions.has(g.players[0].playerId), 'refused for another question');
  g.answer(g.players[0], true, { promptId: g.room.deck[0].id });
  g.answer(g.players[0], false, { promptId: g.room.deck[0].id });
  g.answer(g.players[1], false);
  ok(g.score(g.players[0]) > 0, 'sent twice: the first one stands');
}

section('What the phone says about its answer');
{
  const sent = { kind: 'answer' as const, promptId: 'q1' };
  const room = (phase: string, answer: boolean, id = 'q1') =>
    ({ phase, currentPrompt: { id }, received: { bluff: false, answer } }) as any;
  ok(deliveryStatus(sent, room('QUESTION_ACTIVE', false)) === 'sending', 'not there yet');
  ok(deliveryStatus(sent, room('QUESTION_ACTIVE', true)) === 'received', 'received');
  ok(deliveryStatus(sent, room('ROUND_REVEAL', true)) === 'received', 'received, and it ended the round');
  ok(deliveryStatus(sent, room('ROUND_REVEAL', false)) === 'missed', 'too late');
  ok(deliveryStatus(sent, room('QUESTION_ACTIVE', false, 'q2')) === 'missed', 'the game has moved on');
  ok(deliveryStatus({ kind: 'bluff', promptId: 'q1' }, room('QUESTION_ACTIVE', false)) === 'missed', 'a fake answer after writing closed');
}

section('A pause stays on its own question');
{
  const g = game(['Mary', 'John']);
  g.host('host:pause_timer');
  g.players.forEach((p) => g.answer(p));
  ok(g.room.phase === 'ROUND_REVEAL' && !g.room.isPaused, 'over once the question is');
  g.host('host:next_step');
  g.host('host:next_step');
  ok(!g.room.isPaused && g.room.timerEndsAt !== null, 'the next question starts unpaused');
}

section('A pause costs no speed points');
{
  const pointsAfter = (steps: (g: ReturnType<typeof game>) => void) => {
    const g = game(['Mary', 'John']);
    g.room.deck[0] = { ...g.room.deck[0], tier: 'rahisi' };
    steps(g);
    g.answer(g.players[0]);
    g.answer(g.players[1], false);
    return g.score(g.players[0]);
  };
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const plain = pointsAfter(() => { skew += 5_000; });
  const slow = pointsAfter(() => { skew += 15_000; });
  ok(slow < plain - 20, 'slower answers do earn less');
  ok(near(plain, pointsAfter((g) => { skew += 5_000; g.host('host:pause_timer'); skew += 15_000; g.host('host:pause_timer'); })), 'answered after a pause');
  ok(near(plain, pointsAfter((g) => { skew += 5_000; g.host('host:pause_timer'); skew += 15_000; })), 'answered during a pause');
  ok(near(plain, pointsAfter((g) => {
    for (let i = 0; i < 2; i++) { skew += 2_500; g.host('host:pause_timer'); skew += 9_000; g.host('host:pause_timer'); }
  })), 'answered after two pauses');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
