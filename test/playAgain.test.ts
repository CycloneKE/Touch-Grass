/**
 * Another game in the same room: carry on with the scores, or start from zero.
 *   npm test
 */
import { GameEngine } from '../src/server/gameEngine.ts';
import { phoneMainAction } from '../src/lib/phoneHelpers.ts';
import { LEFT_ROOM_CLOSE_CODE } from '../src/shared/playerNames.ts';
import { EVENT_TEMPLATES, nameAfterChange } from '../src/shared/events.ts';
import { formatLabel } from '../src/shared/types.ts';
import { carryingOnLine, gamesTogetherLine, nextGameLine, offersScoreChoice } from '../src/shared/playAgain.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function socket() {
  return { OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); }, close() {} } as any;
}
const engine: any = new GameEngine();
engine.lobbyGhostGraceMs = 20;
engine.onRankedNight = () => null;

function setup(names: string[], params: object = {}) {
  const { code, hostSecret } = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5, ...params });
  const room = engine.rooms.get(code);
  const send = (ws: any, msg: object) => engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));
  const tv = socket();
  if (!room.onPhones) send(tv, { type: 'host:attach', hostSecret });
  const join = (name: string, extra: object = {}) => {
    const ws = socket();
    send(ws, { type: 'player:join', name, ...extra });
    const seat = ws.sent.find((m: any) => m.type === 'player:assigned');
    return { ws, playerId: seat?.playerId, reconnectToken: seat?.reconnectToken };
  };
  const phones = names.map((n, i) => join(n, i === 0 && room.onPhones ? { hostSecret } : {}));
  const host = (type: string, extra: object = {}) => send(tv, { type: `host:${type}`, hostSecret, ...extra });
  const tap = (action: string, extra: object = {}) =>
    send(phones[0].ws, { type: 'player:control', playerId: phones[0].playerId, reconnectToken: phones[0].reconnectToken, action, phase: room.phase, roundIndex: room.roundIndex, ...extra });
  /** Plays to the final screen, everybody ending with these scores. */
  const finish = (...scores: number[]) => {
    engine.clearRoomTimer(room);
    room.phase = 'GAME_OVER';
    [...room.players.values()].forEach((p: any, i) => { p.score = scores[i] ?? p.score; p.stats.correctCount = 3; p.streak = 2; });
  };
  const scores = () => [...room.players.values()].map((p: any) => `${p.name}${p.score}`).join(' ');
  const state = () => phones[0].ws.sent.filter((m: any) => m.type === 'room:state').at(-1).state;
  const drop = (i: number, closeCode?: number) => engine.handleSocketClose(phones[i].ws, closeCode);
  return { room, host, tap, join, finish, scores, state, drop, phones };
}

section('1. carrying on');
{
  const g = setup(['A', 'B', 'C']);
  g.host('start_game');
  ok(g.state().gamesInScores === 0, 'a first game starts from zero');
  g.finish(500, 300, 0);
  g.host('play_again', { keepScores: true });
  ok(g.room.phase === 'LOBBY' && g.scores() === 'A500 B300 C0', 'the points are still there in the lobby');
  ok(g.state().gamesInScores === 1, 'and every screen is told');
  g.host('play_again', { keepScores: true });
  ok(g.room.gamesInScores === 1, 'a second press does not count the game twice');
  g.host('play_again', { keepScores: false });
  ok(g.scores() === 'A500 B300 C0', 'nor does a late press wipe the points');
  g.join('D');
  g.host('start_game');
  ok(g.scores() === 'A500 B300 C0 D0', 'the next game goes on from them; somebody new has none');
  const p = [...g.room.players.values()][0] as any;
  ok(p.stats.correctCount === 0 && p.streak === 0, 'awards and streaks are for one game');
  g.finish();
  g.host('play_again', { keepScores: true });
  ok(g.room.gamesInScores === 2, 'a third game knows of two');
  g.host('clear_scores');
  ok(g.scores() === 'A0 B0 C0 D0' && g.state().gamesInScores === 0, 'a change of mind in the lobby');
  g.host('start_game');
  g.room.players.get(g.phones[0].playerId).score = 100;
  g.host('clear_scores');
  ok(g.scores().startsWith('A100'), 'never in the middle of a game');
  engine.clearRoomTimer(g.room);
}

section('2. starting from zero');
{
  const g = setup(['A', 'B', 'C']);
  g.host('start_game');
  g.finish(500, 300, 100);
  g.host('play_again', { keepScores: false });
  ok(g.scores() === 'A0 B0 C0', 'the points are gone');
  g.finish(500, 300, 100);
  g.host('play_again');
  ok(g.scores() === 'A0 B0 C0' && g.room.gamesInScores === 0, 'a page from before this choice still starts from zero');
}

section('3. from a phone');
for (const onPhones of [false, true]) {
  const g = setup(['A', 'B', 'C'], { onPhones });
  const where = onPhones ? 'no TV' : 'with a TV';
  g.tap('start_game');
  g.finish(500, 300, 100);
  g.tap('play_again', { keepScores: true });
  ok(g.scores() === 'A500 B300 C100' && g.room.gamesInScores === 1, `${where}: the phone in control carries on`);
  g.tap('clear_scores');
  ok(g.scores() === 'A0 B0 C0', `${where}: and can change its mind`);
}

section('4. phones that drop out between games');
{
  const g = setup(['A', 'B', 'C', 'D']);
  g.host('start_game');
  g.finish(500, 300, 100, 0);
  g.host('play_again', { keepScores: true });
  g.drop(1);
  g.drop(2, LEFT_ROOM_CLOSE_CODE);
  g.drop(3);
  await wait(60);
  const left = g.scores();
  ok(left.includes('B300'), 'a locked phone keeps its points');
  ok(!left.includes('C100'), 'somebody who pressed Leave is gone, points and all');
  ok(!left.includes('D0'), 'somebody without points is cleared away as before');
  g.host('start_game');
  ok(g.scores().includes('B300'), 'also once the next game starts');
  engine.clearRoomTimer(g.room);
  const c = setup(['A', 'B'], { mode: 'couples', occasion: 'couples' });
  c.host('start_game');
  c.finish(500, 300);
  c.host('play_again', { keepScores: true });
  c.drop(1);
  c.join('New');
  c.host('start_game');
  ok(c.scores() === 'A500 New0', 'a couples game never has three people');
  engine.clearRoomTimer(c.room);
}

section('5. a Ranked night');
{
  const g = setup(['A', 'B', 'C'], { group: { id: 'abcdefghjk', name: 'Table 5' } });
  g.host('start_game');
  g.finish(500, 300, 100);
  ok(!offersScoreChoice(g.room.ranked ? { ranked: g.state().ranked, players: g.state().players } : {}), 'there is no choice to make');
  g.host('play_again', { keepScores: true });
  ok(g.scores() === 'A0 B0 C0' && g.room.gamesInScores === 0, 'and asking for it anyway changes nothing');
}

section('6. what the buttons say');
{
  const base = { phase: 'GAME_OVER', roundIndex: 4, totalRounds: 5 } as const;
  const players = [{ score: 100 }] as any;
  ok(phoneMainAction({ ...base, players }, false).label === 'Play again, keep scores', 'the main button carries on');
  ok(phoneMainAction({ ...base, players: [{ score: 0 }] as any }, false).label === 'Play again', 'nothing to keep, nothing to ask');
  ok(phoneMainAction({ ...base, players, ranked: {} as any }, true).label === 'Cheza tena', 'a Ranked night just plays again');
  ok(gamesTogetherLine(0, false) === null && gamesTogetherLine(1, false) === 'Scores from 2 games together', 'the final screen counts the games');
  ok(carryingOnLine(1, false).includes('last game') && carryingOnLine(2, true).includes('michezo 2'), 'and so does the lobby');
}

section('7. a room the server no longer has');
{
  const ws = socket();
  engine.handleSocketMessage(ws, JSON.stringify({ type: 'host:attach', roomCode: 'ZZZZ', hostSecret: 'x' }));
  ok(ws.sent[0].type === 'error' && ws.sent[0].roomGone === true, 'the screen is told that it is gone');
}

section('8. another game in the same room');
{
  const g = setup(['A', 'B', 'C']);
  g.host('start_game');
  g.host('update_config', { event: 'gen_z' });
  ok(g.room.occasion === 'squad' && g.room.eventName === '', 'nothing changes in the middle of a game');
  g.finish(500, 300, 100);
  g.host('update_config', { event: 'gen_z', formats: ['football', 'movies'], totalRounds: 7 });
  ok(g.room.phase === 'GAME_OVER' && g.scores() === 'A500 B300 C100', 'the final screen and its scores stay');
  ok(nextGameLine(g.state(), false) === 'Next game: Gen Z night, 2 categories', 'and it says what comes next');
  g.host('play_again', { keepScores: true });
  ok(g.state().totalRounds === 7, 'the lobby shows the new length, not the last one');
  g.host('start_game');
  ok(g.room.deck.length === 7 && g.room.deck.every((p: any) => ['football', 'movies'].includes(p.format)), 'only the new categories are dealt');
  ok(g.scores() === 'A500 B300 C100', 'with the scores kept');
  g.finish();
  g.host('update_config', { event: 'date' });
  ok(g.room.mode !== 'couples', 'Date night is refused with three players');
  g.host('update_config', { event: 'pub' });
  g.host('play_again', { keepScores: true });
  ok(g.room.occasion === 'pub' && g.room.controllerId === g.phones[0].playerId, 'changing to a pub quiz does not take the controls away');
}
{
  const g = setup(['A', 'B', 'C'], { onPhones: true, formats: ['kitendawili'], eventName: formatLabel('kitendawili') });
  g.tap('start_game');
  g.finish(500, 300, 100);
  g.tap('update_config', { event: 'office', formats: ['made_in_africa'], totalRounds: 12 });
  g.tap('play_again', { keepScores: false });
  g.join('D');
  ok(g.room.formats.join() === 'made_in_africa' && g.room.totalRounds === 12, 'no TV: the change lasts when somebody else joins');
  ok(g.state().eventName === 'Office party', 'and the room is no longer named after the old category');
  const two = setup(['A', 'B'], { onPhones: true, formats: ['football'] });
  two.tap('update_config', { event: 'date' });
  ok(two.room.mode === 'couples' && two.room.pairGame === 'couples', 'two phones can change to Date night');
  two.tap('update_config', { event: 'family' });
  ok(two.room.mode === 'big_room' && two.room.formats.includes('kitendawili'), 'and back to a quiz');
}
{
  const g = setup(['A', 'B', 'C'], { group: { id: 'abcdefghjk', name: 'Table 5' } });
  const before = JSON.stringify([g.room.formats, g.room.totalRounds, g.room.eventName]);
  g.host('update_config', { event: 'gen_z', formats: ['football'], totalRounds: 7 });
  ok(JSON.stringify([g.room.formats, g.room.totalRounds, g.room.eventName]) === before, 'a Ranked night cannot be changed');
  const gen = EVENT_TEMPLATES.find((t) => t.id === 'gen_z');
  ok(nameAfterChange('Pub quiz', gen) === 'Gen Z night' && nameAfterChange("Mary's 30th", gen) === "Mary's 30th", 'a name the host typed stays');
  ok(nameAfterChange(formatLabel('football'), undefined) === '', 'a room named after one category loses that name');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
