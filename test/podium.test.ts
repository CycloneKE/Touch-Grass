/**
 * The end of a game: third place, then second, then the winner.
 *   npm test
 */
import { GameEngine } from '../src/server/gameEngine.ts';
import { podiumBuildUp, podiumPlaces } from '../src/shared/podium.ts';
import { phoneMainAction } from '../src/lib/phoneHelpers.ts';
import { ignoreKeysForMs, primaryActionForPhase } from '../src/lib/tvControls.ts';
import { joinNames } from '../src/lib/podiumText.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

const people = (...scores: number[]) =>
  scores.map((score, i) => ({ id: `p${i}`, name: 'ABCDEFGHIJ'[i], avatarId: 'simba', score }));
/** "3C 2B" is third place C, then second place B. */
const read = (steps: ReturnType<typeof podiumPlaces>) =>
  steps.map((s) => s.place + s.players.map((p) => p.name).join('')).join(' ');
const buildUp = (...scores: number[]) => read(podiumBuildUp(people(...scores), 'squad'));

section('1. which places are revealed before the winner');
ok(buildUp(500, 400, 300, 200) === '3C 2B', 'third, then second');
ok(buildUp(200, 300, 400, 500) === '3B 2C', 'whatever order they joined in');
ok(buildUp(500, 400, 300) === '3C 2B', 'three players');
ok(buildUp(500, 400) === '', 'two players: second place would name the winner');
ok(podiumBuildUp(people(500, 400, 300), 'couples').length === 0, 'a couples game goes straight to the result');
ok(buildUp(500, 400, 300, 300, 300) === '3CDE 2B', 'a tie for third is shown together');
ok(buildUp(500, 400, 400, 300) === '2BC', 'a tie for second leaves no third');
ok(buildUp(500, 500, 300, 200) === '3C', 'a tie for first leaves no second');
ok(buildUp(500, 500, 500, 200) === '', 'three level on top: straight to the result');
ok(buildUp(0, 0, 0) === '' && podiumPlaces(people(0, 0, 0)).length === 0, 'nobody scored: no podium');
ok(buildUp(500, 400, 0) === '2B', 'nobody is called out for having no points');
ok(read(podiumPlaces(people(500, 500, 300))) === '1AB 3C', 'the final podium puts a tie on one step');
ok(joinNames(['A', 'B', 'C'], false) === 'A, B and C' && joinNames(['A', 'B'], true) === 'A na B', 'names are joined');

function socket() {
  return { OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); }, close() {} } as any;
}
const engine: any = new GameEngine();
/** A game standing on the answer to its last question, with these scores. */
function atTheEnd(...scores: number[]) {
  const { code, hostSecret } = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5 });
  const send = (ws: any, msg: object) => engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));
  const tv = socket();
  send(tv, { type: 'host:attach', hostSecret });
  const phones = scores.map((_, i) => {
    const ws = socket();
    send(ws, { type: 'player:join', name: 'ABCDEFGHIJ'[i] });
    const { playerId, reconnectToken } = ws.sent.find((m: any) => m.type === 'player:assigned');
    return { ws, playerId, reconnectToken };
  });
  send(tv, { type: 'host:start_game', hostSecret });
  const room = engine.rooms.get(code);
  engine.clearRoomTimer(room);
  room.roundIndex = room.deck.length - 1;
  room.phase = 'ROUND_REVEAL';
  [...room.players.values()].forEach((p: any, i) => { p.score = scores[i]; });
  const last = (ws: any) => ws.sent.filter((m: any) => m.type === 'room:state').at(-1).state;
  return {
    room, phones, send, last, tv,
    next: (extra: object = {}) => send(tv, { type: 'host:next_step', hostSecret, ...extra }),
    tap: (extra: object = {}) =>
      send(phones[0].ws, { type: 'player:control', ...phones[0], ws: undefined, action: 'next_step', phase: room.phase, roundIndex: room.roundIndex, podiumShown: last(tv).podium?.shown.length, ...extra }),
    again: () => send(tv, { type: 'host:play_again', hostSecret }),
  };
}

section('2. the game walks through the places');
{
  const g = atTheEnd(500, 400, 300, 200);
  g.next();
  const s = g.last(g.phones[3].ws);
  ok(s.phase === 'PODIUM' && read(s.podium.shown) === '3C' && s.podium.next === 2, 'third place first');
  ok(phoneMainAction(s, false).label === 'Show second place', 'the button says what comes next');
  g.next({ podiumShown: 0 });
  ok(read(g.last(g.tv).podium.shown) === '3C', 'a press meant for the screen before does not skip a place');
  g.tap();
  ok(read(g.last(g.tv).podium.shown) === '3C 2B' && g.last(g.tv).podium.next === 1, 'the phone in control reveals second');
  ok(phoneMainAction(g.last(g.tv), true).label === 'Onyesha nafasi ya kwanza', 'and first is next, in Kiswahili too');
  g.tap({ podiumShown: 1 });
  ok(g.room.phase === 'PODIUM', 'a late tap from the phone is ignored');
  engine.handleSocketClose(g.phones[1].ws);
  ok(read(g.last(g.tv).podium.shown) === '3C 2B', 'somebody leaving changes nothing');
  g.next();
  ok(g.room.phase === 'GAME_OVER' && g.last(g.tv).podium === null, 'then the winner');
  g.again();
  ok(g.room.phase === 'LOBBY', 'and the room can play again');
}
{
  const g = atTheEnd(500, 400);
  g.next();
  ok(g.room.phase === 'GAME_OVER', 'two players go straight to the result');
  const t = atTheEnd(500, 500, 300);
  t.next();
  ok(!JSON.stringify(t.last(t.tv).podium).includes('"place":1'), 'the winners are not in what is sent as revealed');
  t.next();
  ok(t.room.phase === 'GAME_OVER', 'a tie on top comes after third');
}

section('3. the remote');
ok(primaryActionForPhase('PODIUM', 4) === 'next_step', 'OK reveals the next place');
ok(ignoreKeysForMs('PODIUM') >= 1000, 'a double press does not skip a place');
ok(ignoreKeysForMs('GAME_OVER') >= 2000, 'one press too many does not start a new game');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
