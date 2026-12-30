/**
 * Regression: a player who left the browser and came back must be the SAME player.
 *   npm test
 *
 * Reported from a family game: after leaving and returning there were two players
 * with one name. Marks went to the new one while the old one sat on zero.
 */
import { GameEngine } from '../src/server/gameEngine.ts';
import { clearSeat, loadSeat, saveSeat, SEAT_MAX_AGE_MS } from '../src/lib/roomSeat.ts';
import { nameKey, SEAT_MOVED_CLOSE_CODE } from '../src/shared/playerNames.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

const engine: any = new GameEngine();

function fakeSocket() {
  const sock: any = {
    OPEN: 1,
    readyState: 1,
    sent: [] as any[],
    closeCode: null as number | null,
    send(raw: string) { this.sent.push(JSON.parse(raw)); },
    close(code: number) { this.readyState = 3; this.closeCode = code; engine.handleSocketClose(this); },
  };
  return sock;
}
const send = (ws: any, code: string, msg: Record<string, unknown>) =>
  engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));
const join = (code: string, name: string, extra: Record<string, unknown> = {}) => {
  const ws = fakeSocket();
  send(ws, code, { ...extra, type: 'player:join', name });
  return {
    ws,
    assigned: ws.sent.find((m: any) => m.type === 'player:assigned'),
    error: ws.sent.find((m: any) => m.type === 'error'),
  };
};
const startedGame = (names: string[], mode = 'squad') => {
  const r = engine.createRoom({ mode, occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5 });
  const joined = names.map((n) => join(r.code, n));
  send(fakeSocket(), r.code, { type: 'host:start_game', hostSecret: r.hostSecret });
  return { code: r.code as string, room: engine.rooms.get(r.code), joined };
};

section('Same browser: the saved seat brings the player back');
{
  const { code, room, joined: [mary] } = startedGame(['Mary', 'John']);
  room.players.get(mary.assigned.playerId).score = 300;
  engine.handleSocketClose(mary.ws);
  const back = join(code, 'Guest', mary.assigned);
  ok(back.assigned?.playerId === mary.assigned.playerId, 'same player');
  const p = room.players.get(mary.assigned.playerId);
  ok(p.score === 300 && p.connected, 'marks are kept');
  ok(p.name === 'Mary', 'returning does not change the name on the TV');
  ok(room.players.size === 2, 'no second player');
}

section('Same browser, old page still open: the new page takes over');
{
  const { code, room, joined: [mary] } = startedGame(['Mary', 'John']);
  const back = join(code, 'Mary', mary.assigned);
  ok(mary.ws.closeCode === SEAT_MOVED_CLOSE_CODE, 'the old page is told');
  const p = room.players.get(mary.assigned.playerId);
  ok(p.connected && p.socket === back.ws, 'closing the old page does not drop the player');
}

section('Another browser: the name of a dropped player is offered back');
{
  const { code, room, joined: [mary] } = startedGame(['Mary', 'John']);
  room.players.get(mary.assigned.playerId).score = 300;
  engine.handleSocketClose(mary.ws);
  const ask = join(code, ' mary ');
  ok(!ask.assigned && room.players.size === 2, 'nobody is added before the person answers');
  ok(ask.error?.nameMatch?.status === 'dropped' && ask.error.nameMatch.score === 300, 'asks, with the marks');
  ok(!JSON.stringify(ask.ws.sent).includes(mary.assigned.reconnectToken), 'the private token is not given away by asking');
  send(ask.ws, code, { type: 'player:join', name: ' mary ', claimSeat: true });
  const assigned = ask.ws.sent.find((m: any) => m.type === 'player:assigned');
  ok(assigned?.playerId === mary.assigned.playerId, 'yes: same player');
  ok(room.players.size === 2 && room.players.get(assigned.playerId).score === 300, 'yes: marks kept, no duplicate');
}

section('Two different people with one first name');
{
  const { code, room, joined: [mary] } = startedGame(['Mary', 'John']);
  const second = join(code, 'MARY', { claimSeat: true });
  ok(!second.assigned && second.error?.nameMatch?.status === 'playing', 'a connected player cannot be taken over by name');
  ok(room.players.get(mary.assigned.playerId).socket === mary.ws, 'the first Mary is untouched');
  send(second.ws, code, { type: 'player:join', name: 'Mary W' });
  ok(second.ws.sent.some((m: any) => m.type === 'player:assigned') && room.players.size === 3, 'joins under a different name');
}

section('Room limits');
{
  const { code, joined } = startedGame(['Asha', 'Brian'], 'couples');
  engine.handleSocketClose(joined[1].ws);
  const back = join(code, 'Brian', { claimSeat: true });
  ok(back.assigned?.playerId === joined[1].assigned.playerId, 'a couple can get its second half back');
  ok(/full/i.test(join(code, 'Asha').error?.message ?? ''), 'a full room says it is full first');
}

section('The seat saved on the phone');
{
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
  saveSeat('abcd', { playerId: 'p1', token: 't1' }, storage, 1000);
  saveSeat('WXYZ', { playerId: 'p2', token: 't2' }, storage, 1000);
  ok(loadSeat('ABCD', storage, 2000)?.playerId === 'p1', 'found again, whatever the case of the code');
  ok(loadSeat('ABCD', storage, 1000 + SEAT_MAX_AGE_MS) === null, 'forgotten after the limit');
  clearSeat('ABCD', storage, 2000);
  ok(loadSeat('ABCD', storage, 2000) === null && loadSeat('WXYZ', storage, 2000)?.token === 't2', 'clearing one room leaves the other');
  data.set('tg_room_seats_v1', '{broken');
  ok(loadSeat('QQQQ', storage, 2000) === null, 'damaged storage is ignored');
}

section('A rude name is refused, and the player can try again');
{
  const r = engine.createRoom({ mode: 'squad', totalRounds: 5 });
  const room = engine.rooms.get(r.code);
  const rude = join(r.code, 'Ma1aya');
  ok(!rude.assigned && /do not allow/.test(rude.error?.message) && room.players.size === 0, 'not let in, and told why');
  send(rude.ws, r.code, { type: 'player:join', name: 'Dickson' });
  ok([...room.players.values()].map((p: any) => p.name).join() === 'Dickson', 'the next name gets in');
  send(fakeSocket(), r.code, { type: 'host:rename_team', hostSecret: r.hostSecret, team: 'A', name: 'F u c k' });
  ok(room.teamNames.A !== 'F u c k', 'nor can a team be called that');
}

console.log(`\nREJOIN: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
console.log('ALL GREEN');
process.exit(0);
