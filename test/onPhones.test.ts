/**
 * A game with no TV: whoever makes the room plays too, and keeps it when their phone sleeps.
 *   npm test
 */
import { GameEngine } from '../src/server/gameEngine.ts';
import { icebreakerKind } from '../src/shared/icebreakerRules.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

function fakeSocket() {
  return {
    OPEN: 1,
    readyState: 1,
    sent: [] as any[],
    send(raw: string) { this.sent.push(JSON.parse(raw)); },
    close() {},
  } as any;
}

const engine: any = new GameEngine();
engine.lobbyGhostGraceMs = 20;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function setup(extra: Record<string, unknown> = {}) {
  const { code, hostSecret } = engine.createRoom({
    mode: 'big_room', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 7, onPhones: true, ...extra,
  });
  const room = engine.rooms.get(code);
  const send = (ws: any, msg: Record<string, unknown>) => engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));
  const join = (name: string, more: Record<string, unknown> = {}) => {
    const ws = fakeSocket();
    send(ws, { type: 'player:join', name, ...more });
    const seat = ws.sent.find((m: any) => m.type === 'player:assigned');
    return { ws, name, id: seat?.playerId as string, token: seat?.reconnectToken as string };
  };
  type P = ReturnType<typeof join>;
  const as = (p: P, msg: Record<string, unknown>) => send(p.ws, { playerId: p.id, reconnectToken: p.token, ...msg });
  const control = (p: P, action: string, more: Record<string, unknown> = {}) =>
    as(p, { type: 'player:control', action, phase: room.phase, roundIndex: room.roundIndex, ...more });
  const drop = (p: P) => engine.handleSocketClose(p.ws);
  const back = (p: P) => {
    p.ws = fakeSocket();
    send(p.ws, { type: 'player:join', name: p.name, playerId: p.id, reconnectToken: p.token });
  };
  const stateOf = (p: P) => p.ws.sent.filter((m: any) => m.type === 'room:state').at(-1).state;
  return { code, hostSecret, room, join, as, control, drop, back, stateOf };
}

section('1. whoever makes the room is player one and runs it');
{
  const g = setup({ occasion: 'pub' });
  const host = g.join('Asha', { hostSecret: g.hostSecret });
  ok(g.room.ownerId === host.id && g.room.controllerId === host.id, 'the host joins as a player with the controls, also in a pub quiz');
  ok(!JSON.stringify(host.ws.sent).includes(g.hostSecret), 'the secret is never sent back');
  g.control(host, 'start_game');
  ok(g.room.phase === 'LOBBY', 'one person cannot start');
  const friend = g.join('Brian', { hostSecret: 'wrong' });
  ok(g.room.ownerId === host.id && g.room.controllerId === host.id, 'a friend does not take over');
  ok(g.stateOf(friend).onPhones === true, 'every phone knows there is no TV');
  g.control(friend, 'start_game');
  ok(g.room.phase === 'LOBBY', 'the friend cannot start');
  g.control(host, 'start_game');
  ok(g.room.phase !== 'LOBBY', 'two people can play');
}

section('2. couples or quiz for two, and the group game for more');
{
  const g = setup();
  const host = g.join('Asha', { hostSecret: g.hostSecret });
  g.join('Brian');
  ok(g.room.mode === 'big_room', 'a quiz unless the host says otherwise');
  g.control(host, 'update_config', { pairGame: 'couples' });
  ok(g.room.mode === 'couples' && g.room.totalRounds === 24, 'couples brings the couples rounds');
  const cate = g.join('Cate');
  ok(Boolean(cate.id) && g.room.mode === 'big_room' && g.room.totalRounds === 7, 'a third person gets in, and the chosen game returns');
  g.drop(cate);
  ok(g.room.mode === 'couples', 'and couples again when they leave');
  g.control(host, 'start_game');
  ok(g.room.deck.length === 24 && g.room.mode === 'couples', 'the couples game is dealt');
  ok(!g.join('Dan').id, 'nobody can join a couples game halfway');
}
{
  const g = setup({ mode: 'couples', occasion: 'couples', formats: ['icebreaker', 'think_twice'], totalRounds: 24 });
  g.join('Asha', { hostSecret: g.hostSecret });
  g.join('Brian');
  ok(g.room.mode === 'couples', 'Date night starts as a couples game');
  ok(Boolean(g.join('Cate').id) && g.room.mode === 'big_room', 'but still lets a third friend in');
}

section('3. a quiz for two leaves out the rounds that need a group');
{
  let bad = 0;
  let dealt = 0;
  for (let i = 0; i < 25; i++) {
    const g = setup({ formats: ['icebreaker', 'sheng_bluff'], totalRounds: 20 });
    const host = g.join('Asha', { hostSecret: g.hostSecret });
    g.join('Brian');
    g.control(host, 'start_game');
    dealt += g.room.deck.length;
    bad += [...g.room.deck, ...g.room.pool].filter((q: any) => ['most_likely', 'dare_story'].includes(icebreakerKind(q) as string)).length;
    clearTimeout(g.room.phaseTimeout);
  }
  ok(dealt > 0 && bad === 0, `no "most likely to" and no dares in ${dealt} questions`);
  const g = setup({ formats: ['sheng_bluff'] });
  const host = g.join('Asha', { hostSecret: g.hostSecret });
  g.join('Brian');
  g.control(host, 'start_game');
  ok(g.room.phase === 'QUESTION_ACTIVE' && g.room.shuffledOptions.length >= 3, 'a fake-answer question is multiple choice for two');
}

section('4. sending the link does not cost the host the room');
{
  const g = setup();
  const host = g.join('Asha', { hostSecret: g.hostSecret });
  const friend = g.join('Brian');
  g.drop(host);
  g.drop(friend);
  await wait(60);
  ok(g.room.players.has(host.id), 'the host is kept while they are in WhatsApp');
  ok(!g.room.players.has(friend.id), 'others are still cleared away');
  g.back(host);
  ok(g.room.controllerId === host.id, 'and the host still has the controls');
}

section('5. the host phone locks in the middle of a couples game');
{
  const g = setup();
  const host = g.join('Asha', { hostSecret: g.hostSecret });
  const friend = g.join('Brian');
  g.control(host, 'update_config', { pairGame: 'couples' });
  g.control(host, 'start_game');
  g.control(host, 'skip_prompt');
  g.room.players.get(host.id).score = 300;
  g.as(friend, { type: 'player:take_control' });
  ok(g.room.controllerId === host.id, 'control cannot be taken from a phone that is here');
  g.drop(host);
  ok(!g.join('Stranger').id, 'nobody can sit down in the empty place');
  g.as(friend, { type: 'player:take_control' });
  ok(g.room.controllerId === friend.id, 'the other player takes over');
  const before = g.room.roundIndex;
  g.control(friend, 'next_step');
  ok(g.room.roundIndex === before + 1, 'and the game goes on');
  g.back(host);
  ok(g.room.players.get(host.id).score === 300 && g.room.players.size === 2, 'the host returns to their own points');
  ok(g.room.controllerId === friend.id, 'without the controls jumping back in mid-question');
  g.as(host, { type: 'player:take_control' });
  ok(g.room.controllerId === host.id, 'the host can take them back');
  while (g.room.phase !== 'GAME_OVER') g.control(host, g.room.phase === 'QUESTION_ACTIVE' ? 'skip_prompt' : g.room.phase === 'TEGA_RITUAL' ? 'open_riddle' : 'next_step');
  g.control(host, 'play_again');
  ok(g.room.phase === 'LOBBY' && g.room.mode === 'couples', 'and the couple can play again');
}

section('6. a game on a TV is as before');
{
  const g = setup({ onPhones: undefined });
  const a = g.join('Asha', { hostSecret: g.hostSecret });
  ok(g.room.ownerId === null && g.stateOf(a).onPhones === false, 'nobody owns it');
  g.control(a, 'start_game');
  ok(g.room.phase !== 'LOBBY', 'and one player can still start it');
}

section('7. a fake-answer round with four and with eight phones');
for (const size of [4, 8]) {
  const g = setup({ formats: ['sheng_bluff'] });
  const host = g.join('Asha', { hostSecret: g.hostSecret });
  const all = [host, ...['Brian', 'Cate', 'Dan', 'Eve', 'Fay', 'Gus', 'Hawa'].slice(0, size - 1).map((n) => g.join(n))];
  g.control(host, 'start_game');
  ok(g.room.phase === 'BLUFF_WRITE', `${size}: everyone writes a fake answer first`);
  // The host's phone locks while the others are writing.
  all.slice(1).forEach((p, i) => g.as(p, { type: 'player:submit_bluff', text: `Made up thing number ${i + 1}` }));
  ok(g.room.phase === 'BLUFF_WRITE', `${size}: the game waits for the last phone`);
  g.drop(host);
  ok(g.room.phase === 'BLUFF_WRITE', `${size}: also when that phone has just locked`);
  g.back(host);
  g.as(host, { type: 'player:submit_bluff', text: 'Made up by the host' });
  ok(g.room.phase === 'QUESTION_ACTIVE', `${size}: then everyone chooses`);
  const options = g.room.bluffOptionsInternal;
  const real = options.find((o: any) => o.isReal);
  const byHost = options.find((o: any) => o.authorId === host.id);
  ok(all.every((p) => !JSON.stringify(g.stateOf(p).bluffChoices).includes('authorName')), `${size}: no phone is told early who wrote what`);
  all.forEach((p, i) => g.as(p, { type: 'player:submit_answer', bluffOptionId: i === 1 || i === 2 ? byHost.id : real.id }));
  ok(g.room.phase === 'ROUND_REVEAL', `${size}: the results show once all have chosen`);
  const reveals = all.map((p) => JSON.stringify(g.stateOf(p).reveal));
  ok(new Set(reveals).size === 1, `${size}: every phone gets the same results`);
  const card = JSON.parse(reveals[0]).bluffOptions.find((o: any) => o.id === byHost.id);
  ok(card.authorName === 'Asha' && card.voterIds.join() === [all[1].id, all[2].id].join(), `${size}: with who wrote the fake and who fell for it`);
  ok(new Set(all.map((p) => JSON.stringify(g.stateOf(p).players.map((x: any) => [x.name, x.score])))).size === 1, `${size}: and the same scores`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
