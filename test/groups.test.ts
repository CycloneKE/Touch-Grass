/**
 * Group boards and Ranked nights: scoring, who may do what, and what is kept.
 *   npm test
 */
import assert from 'node:assert/strict';
import { GameEngine } from '../src/server/gameEngine.ts';
import { Groups, type GroupRecord, type SeasonRecord } from '../src/server/groups.ts';
import { monthBefore, monthPoints, nightOf, RANKED_FORMATS, RANKED_ROUNDS, yearRecap, type RankedOutcome } from '../src/shared/groups.ts';

const DAY = 24 * 60 * 60 * 1000;
const settle = () => new Promise((r) => setTimeout(r, 5));

/** A stand-in for the database, which can be switched off. */
function fakeDb(rows: unknown[] = [], months: SeasonRecord[] = []) {
  const saved = new Map<string, any>(rows.map((r: any) => [r.id, r]));
  const seasons = new Map<string, SeasonRecord>(months.map((s) => [s.month, s]));
  return {
    saved,
    seasons,
    up: true,
    async loadGroups() { return this.up ? [...saved.values()] : null; },
    async saveGroup(g: GroupRecord) { if (this.up) saved.set(g.id, structuredClone(g)); return this.up; },
    async loadSeasons() { return this.up ? [...seasons.values()] : null; },
    async saveSeason(s: SeasonRecord) { if (this.up) seasons.set(s.month, structuredClone(s)); return this.up; },
    async deleteGroup(id: string) { if (this.up) saved.delete(id); return this.up; },
  };
}

let now = Date.parse('2026-12-10T18:00:00Z');
const clock = () => now;
const made = (r: ReturnType<Groups['create']>) => { assert.ok('id' in r, JSON.stringify(r)); return r; };
const good = { players: 4, right: 30, asked: 48, categories: { football: { right: 3, asked: 4 }, roots: { right: 1, asked: 4 } } };

// A night after midnight belongs to the evening before, in Kenya's time.
assert.equal(nightOf(Date.parse('2026-12-31T21:30:00Z')), '2026-12-31');
assert.equal(nightOf(Date.parse('2027-01-01T02:30:00Z')), '2027-01-01');

// Only the best three nights of the month count.
const night = (day: string, right: number) => ({ day, players: 3, right, asked: 100, categories: {} });
assert.equal(monthPoints([night('2026-12-01', 50), night('2026-12-02', 80), night('2026-12-03', 60), night('2026-12-04', 70), night('2026-11-30', 100)], '2026-12'), 210);

{ // Names
  const groups = new Groups(fakeDb(), clock);
  assert.ok('error' in groups.create('ab'));
  assert.ok('error' in groups.create('M a l a y a'));
  assert.ok('error' in groups.create(undefined));
}

{ // Who may do what, and what is kept
  const db = fakeDb();
  const groups = new Groups(db, clock);
  const { id, key } = made(groups.create('  Table   5 Legends '));
  await settle();
  assert.equal(db.saved.get(id).name, 'Table 5 Legends');
  assert.ok(!JSON.stringify(db.saved.get(id)).includes(key), 'the key itself is never stored');
  assert.equal(groups.kept(id, 'wrong'), null);
  assert.equal(groups.kept(id, undefined), null);
  assert.ok(groups.kept(id, key));
  assert.equal(groups.view(id)!.listing, undefined, 'a visitor is not told about requests');
  assert.equal(groups.view(id, key)!.listing, 'private');

  assert.equal(groups.addNight(id, { ...good, players: 2 }).status, 'too_few');
  assert.deepEqual(groups.addNight(id, good), { points: 63, players: 4, status: 'saved' } satisfies RankedOutcome);
  assert.equal(groups.addNight(id, { ...good, right: 48 }).status, 'played_today');
  assert.equal(groups.addNight('gone', good).status, 'gone');
  await settle();
  assert.deepEqual(db.saved.get(id).nights, [{ day: '2026-12-10', ...good }], 'only the totals are kept');
  assert.deepEqual(
    Object.keys(db.saved.get(id)).sort(),
    ['createdAt', 'id', 'keyHash', 'lastPlayedAt', 'listing', 'name', 'nights', 'reports'],
    'a new field here may need a line on the privacy page'
  );

  // Nothing is public until an admin approves it.
  assert.equal(groups.board().rows.length, 0);
  assert.equal(groups.decide(id, true), false, 'a private group cannot be put on the board');
  assert.equal(groups.report(id), false);
  const group = groups.kept(id, key)!;
  groups.setPublic(group, true);
  assert.equal(groups.board().rows.length, 0);
  assert.equal(groups.forAdmin()[0].listing, 'asked');
  groups.decide(id, true);
  assert.deepEqual(groups.board().rows.map((r) => [r.place, r.name, r.points]), [[1, 'Table 5 Legends', 63]]);
  assert.equal(groups.view(id)!.place, 1);
  assert.ok(groups.report(id));
  assert.equal(groups.forAdmin()[0].reports, 1);
  groups.decide(id, false);
  assert.equal(groups.board().rows.length, 0);
  groups.setPublic(group, false);
  groups.setPublic(group, true);
  assert.equal(group.listing, 'refused', 'a refused name cannot ask again');

  assert.ok(groups.remove(id));
  await settle();
  assert.equal(db.saved.size, 0, 'deleting a group deletes it from the database');
}

{ // Old nights and quiet groups go, and a database that is down loses nothing
  const db = fakeDb();
  const groups = new Groups(db, clock);
  const busy = made(groups.create('Busy group'));
  const quiet = made(groups.create('Quiet group'));
  await settle();
  const start = now;
  for (let i = 0; i < 7; i++) {
    groups.addNight(busy.id, good);
    now += 60 * DAY;
  }
  await settle();
  await groups.sync();
  assert.ok(!db.saved.has(quiet.id), 'gone after 90 quiet days');
  assert.ok(db.saved.has(busy.id));
  now += DAY;
  groups.addNight(busy.id, good);
  await settle();
  await groups.sync();
  assert.ok(db.saved.get(busy.id).nights.every((n: any) => n.day >= nightOf(now - 400 * DAY)), 'nights go after 400 days');
  now = start;

  const down = fakeDb([...db.saved.values()]);
  down.up = false;
  const again = new Groups(down, clock);
  await again.sync();
  const late = made(again.create('Made while offline'));
  await settle();
  assert.ok(!down.saved.has(late.id));
  down.up = true;
  await again.sync();
  assert.ok(down.saved.has(late.id), 'saved once the database is back');
  assert.ok(again.view(busy.id), 'and the earlier groups are read');
}

assert.equal(monthBefore('2027-01'), '2026-12');
assert.equal(monthBefore('2027-10'), '2027-09');

{ // Seasons: who wins a month, and who is shown in the Hall of Fame
  const start = now;
  const result = (right: number) => ({ players: 4, right, asked: 100, categories: {} });
  const db = fakeDb();
  const groups = new Groups(db, clock);
  await groups.sync();
  const list = (name: string) => {
    const m = made(groups.create(name));
    groups.setPublic(groups.kept(m.id, m.key)!, true);
    groups.decide(m.id, true);
    return m;
  };
  const [first, equal, lower] = [list('First group'), list('Equal group'), list('Lower group')];
  const secret = made(groups.create('Private group'));
  now = Date.parse('2026-12-20T18:00:00Z');
  groups.addNight(first.id, result(80));
  groups.addNight(equal.id, result(80));
  groups.addNight(lower.id, result(60));
  groups.addNight(secret.id, result(100));

  now = Date.parse('2027-01-01T01:30:00Z');
  await groups.sync();
  assert.deepEqual(groups.board().hall, [], 'at 04:30 in Kenya, December is still being played');
  now = Date.parse('2027-01-01T02:05:00Z');
  await groups.sync();
  assert.deepEqual(groups.board().rows, [], 'the new month starts empty');
  assert.deepEqual(groups.board().hall.map((s) => [s.month, s.winners.map((w) => w.name).sort()]), [['2026-12', ['Equal group', 'First group']]]);
  assert.ok(!JSON.stringify([...db.seasons.values()]).includes('First'), 'names are kept only with the group');
  assert.deepEqual(groups.view(first.id)!.past, [{ month: '2026-12', points: 80, nights: 1, won: true }]);
  assert.equal(groups.view(secret.id)!.past[0].won, false, 'a private group cannot win');

  // Joining the board late changes nothing.
  groups.setPublic(groups.kept(secret.id, secret.key)!, true);
  groups.decide(secret.id, true);
  await groups.sync();
  assert.equal(groups.board().hall[0].winners.length, 2);

  // A server that was off for a while closes every month it missed, and starts from what was saved.
  now = Date.parse('2027-01-15T18:00:00Z');
  groups.addNight(lower.id, result(60));
  await settle();
  now = Date.parse('2027-03-02T18:00:00Z');
  const restarted = new Groups(db, clock);
  await restarted.sync();
  assert.deepEqual([...db.seasons.keys()].sort(), ['2026-11', '2026-12', '2027-01', '2027-02']);
  assert.deepEqual(restarted.board().hall.map((s) => s.month), ['2027-01', '2026-12']);

  // Quiet for years: a champion stays, the others go.
  now = Date.parse('2028-06-01T18:00:00Z');
  await restarted.sync();
  assert.ok(!db.saved.has(secret.id));
  assert.deepEqual(db.saved.get(first.id).nights, []);
  assert.deepEqual(restarted.view(first.id)!.past, [{ month: '2026-12', points: 80, nights: 1, won: true }]);

  // Leaving the board hides a champion, and deleting it removes every trace.
  restarted.setPublic(restarted.kept(lower.id, lower.key)!, false);
  assert.deepEqual(restarted.board().hall.map((s) => s.month), ['2026-12']);
  restarted.decide(equal.id, false);
  assert.deepEqual(restarted.board().hall[0].winners.map((w) => w.name), ['First group']);
  restarted.remove(first.id);
  await settle();
  assert.ok(!db.saved.has(first.id));
  assert.ok(!JSON.stringify([...db.seasons.values()]).includes(first.id));
  now = start;
}

{ // The first time ever, only the month just ended is closed; nothing is closed while the database is down
  const db = fakeDb();
  db.up = false;
  const groups = new Groups(db, clock);
  await groups.sync();
  assert.equal(db.seasons.size, 0);
  db.up = true;
  await groups.sync();
  assert.deepEqual([...db.seasons.keys()], ['2026-11']);
}

{ // A year's recap
  const n = (day: string, right: number, football: number, roots: number) =>
    ({ day, players: 4, right, asked: 48, categories: { football: { right: football, asked: 4 }, roots: { right: roots, asked: 4 } } });
  const nights = [n('2026-12-30', 48, 4, 4), n('2027-01-02', 24, 4, 0), n('2027-05-01', 36, 3, 1), n('2027-12-31', 30, 4, 1)];
  assert.equal(yearRecap(nights.slice(0, 3), '2027-05-02', []), null, 'two nights are too few');
  const recap = yearRecap(nights, '2028-01-31', ['2026-12', '2027-05'])!;
  assert.deepEqual(recap, {
    year: '2027', soFar: false, nights: 3, right: 90, percent: 63, bestNight: { day: '2027-05-01', points: 75 },
    best: { format: 'football', percent: 92 }, worst: { format: 'roots', percent: 17 }, won: ['2027-05'],
  });
  assert.equal(yearRecap(nights, '2028-02-01', []), null, 'gone in February');
  assert.equal(yearRecap(nights, '2027-12-31', [])!.soFar, false);
  assert.equal(yearRecap([...nights, n('2027-06-01', 1, 1, 1)], '2027-11-30', [])!.soFar, true);
  const same = yearRecap(nights.map((x) => ({ ...x, categories: {} })), '2027-12-31', [])!;
  assert.deepEqual([same.best, same.worst], [null, null], 'nights saved before categories were kept');
  // On the last day of January, the whole year before is still there.
  assert.ok(nightOf(Date.parse('2028-01-31T18:00:00Z') - 400 * DAY) <= '2027-01-01');
}

// ---- A Ranked night in a real room ----
const engine: any = new GameEngine();
const got: any[] = [];
engine.onRankedNight = (groupId: string, result: any): RankedOutcome => {
  got.push({ groupId, ...result });
  return { points: 50, players: result.players, status: 'saved' };
};
const socket = () => ({ OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); }, close() {} }) as any;

for (const onPhones of [true, false]) {
  got.length = 0;
  const { code, hostSecret } = engine.createRoom({
    group: { id: 'abcdefghjk', name: 'Table 5' }, onPhones, languageMix: 'swahili',
    // All of this is ignored.
    difficulty: 'easy', totalRounds: 3, formats: ['icebreaker'], mode: 'couples', own: { name: 'X', questions: [] },
  });
  const room = engine.rooms.get(code);
  const send = (ws: any, msg: object) => engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, hostSecret, ...msg }));
  const players = ['Asha', 'Brian', 'Cate', 'Dan'].map((name) => {
    const ws = socket();
    send(ws, { type: 'player:join', name });
    return ws;
  });
  const host = players[0];
  send(host, { type: 'host:update_config', difficulty: 'easy', totalRounds: 3, formats: ['icebreaker'], mode: 'couples', languageMix: 'english' });
  assert.equal(room.languageMix, 'english');
  assert.deepEqual([room.difficulty, room.totalRounds, room.mode], ['mixed', RANKED_ROUNDS, 'big_room']);
  assert.equal(engine.checkAndRecordRoomAiGeneration(code, hostSecret).ok, false);
  assert.equal(engine.approveAiPromptsForRoom(code, hostSecret, []).ok, false);

  send(host, { type: 'host:start_game' });
  assert.deepEqual(room.deck.map((p: any) => p.format).sort(), [...RANKED_FORMATS].sort(), 'one question from each category');
  const dealt = room.deck.map((p: any) => p.id);
  for (let i = 0; i < RANKED_ROUNDS; i++) {
    if (room.phase === 'TEGA_RITUAL') send(host, { type: 'host:open_riddle' });
    assert.equal(room.phase, 'QUESTION_ACTIVE', `question ${i + 1}`);
    // Asha is always right, Brian always wrong, Cate always passes, Dan answers twice and then says nothing.
    send(players[0], { type: 'player:submit_answer', optionIndex: room.shuffledCorrectIndex });
    send(players[1], { type: 'player:submit_answer', optionIndex: (room.shuffledCorrectIndex + 1) % 3 });
    send(players[2], { type: 'player:submit_answer', skipped: true });
    if (i < 2) send(players[3], { type: 'player:submit_answer', optionIndex: room.shuffledCorrectIndex });
    else send(host, { type: 'host:skip_prompt' });
    assert.equal(room.phase, 'ROUND_REVEAL');
    if (i < RANKED_ROUNDS - 1) {
      assert.equal(got.length, 0, 'nothing is counted before the end');
      send(host, { type: 'host:next_step' });
      send(host, { type: 'host:next_step' });
    }
  }
  assert.deepEqual(room.deck.map((p: any) => p.id), dealt, 'the questions are not changed to suit the room');
  const { categories, ...totals } = got[0];
  assert.deepEqual(got.length, 1);
  assert.deepEqual(totals, { groupId: 'abcdefghjk', players: 2, right: RANKED_ROUNDS + 2, asked: RANKED_ROUNDS * 4 });
  assert.deepEqual(Object.keys(categories).sort(), [...RANKED_FORMATS].sort());
  assert.ok(Object.values(categories).every((t: any) => t.asked === 4), 'one question a category, for the four in the room');
  assert.equal(Object.values(categories).reduce((sum: number, t: any) => sum + t.right, 0), RANKED_ROUNDS + 2);
  send(host, { type: 'host:next_step' });
  assert.equal(room.phase, 'PODIUM', 'a Ranked night also names second place before the winner');
  send(host, { type: 'host:next_step' });
  assert.equal(room.phase, 'GAME_OVER');
  const { ranked } = players[1].sent.at(-1).state;
  assert.deepEqual(ranked, { groupId: 'abcdefghjk', name: 'Table 5', outcome: { points: 50, players: 2, status: 'saved' } });
  send(host, { type: 'host:play_again' });
  send(host, { type: 'host:start_game' });
  assert.deepEqual([room.ranked.asked, room.ranked.outcome, room.ranked.categories], [0, null, {}], 'a second game starts from nothing');
  engine.clearRoomTimer(room);
}

const plain = engine.createRoom({ mode: 'squad' });
assert.equal(engine.rooms.get(plain.code).ranked, null);

console.log('groups: all checks passed');
process.exit(0);
