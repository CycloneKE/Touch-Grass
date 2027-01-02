/**
 * The weekly board for single players: nicknames, marking, leagues, and what is kept.
 *   npm test
 */
import assert from 'node:assert/strict';
import { buildDailyChallenge } from '../src/server/dailyQuiz.ts';
import { ALL_EAST_AFRICAN_NICKNAMES } from '../src/lib/nicknameGenerator.ts';
import { isRudeName } from '../src/shared/rudeWords.ts';
import { markDay, WeeklyPlayers, type DayTotals, type WeeklyPlayer } from '../src/server/weeklyPlayers.ts';
import { BEST_DAYS, betterThan, FIRST_SPLIT, LEAGUE_FULL, nicknameFault, weekCloses, weekOf, weekPoints } from '../src/shared/weekly.ts';

const DAY = 24 * 60 * 60 * 1000;
const settle = () => new Promise((r) => setTimeout(r, 5));

function fakeDb(players: unknown[] = [], totals: unknown[] = []) {
  const saved = new Map<string, any>(players.map((p: any) => [p.id, p]));
  const days = new Map<string, any>(totals.map((t: any) => [t.day, t]));
  return {
    saved,
    days,
    up: true,
    async loadWeekly() { return this.up ? { players: [...saved.values()], totals: [...days.values()] } : null; },
    async saveWeeklyPlayer(p: WeeklyPlayer) { if (this.up) saved.set(p.id, structuredClone(p)); return this.up; },
    async deleteWeeklyPlayer(id: string) { if (this.up) saved.delete(id); return this.up; },
    async saveDayTotals(t: DayTotals) { if (this.up) days.set(t.day, structuredClone(t)); return this.up; },
    async deleteDayTotals(day: string) { if (this.up) days.delete(day); return this.up; },
  };
}

// Wednesday 30 December 2026, 21:00 in Kenya.
let now = Date.parse('2026-12-30T18:00:00Z');
const clock = () => now;
const made = (r: ReturnType<WeeklyPlayers['join']>) => { assert.ok('id' in r, JSON.stringify(r)); return r; };
const refused = (r: ReturnType<WeeklyPlayers['join']>) => { assert.ok('error' in r, JSON.stringify(r)); return r.error; };
/** A day's answers, with the first `right` of the six correct. */
const played = (day: string, right: number) => ({
  day,
  picks: buildDailyChallenge(day).map((q, i) => ({ id: q.id, pick: i < right ? q.correctDisplayIndex : (q.correctDisplayIndex + 1) % q.optionOrder.length })),
});

// Weeks run from Monday to Sunday in Kenya, across a new year too.
assert.equal(weekOf('2026-12-28'), '2026-12-28');
assert.equal(weekOf('2027-01-03'), '2026-12-28');
assert.equal(weekOf('2027-01-04'), '2027-01-04');
assert.equal(new Date(weekCloses('2026-12-28')).toISOString(), '2027-01-03T21:00:00.000Z');
assert.equal(weekPoints({ a: 100, b: 500, c: 300, d: 200, e: 400, f: 600 }), 2000);
assert.equal(BEST_DAYS, 5);

// Comparing with others
assert.equal(betterThan([1, 1, 1], 2), null, 'too few players to compare');
assert.equal(betterThan([2, 2, 2, 2, 1, 1, 1], 6), 100);
assert.equal(betterThan([2, 2, 2, 2, 1, 1, 1], 0), 0);
assert.equal(betterThan([5, 0, 0, 0, 0, 0, 6], 6), 50);

{ // Nicknames
  for (const name of ALL_EAST_AFRICAN_NICKNAMES) {
    assert.equal(nicknameFault(name), 'given_out', name);
    assert.ok(nicknameFault(name.toUpperCase().replace(/ /g, '-')), name);
  }
  for (const name of ['chaibreak', 'Chai Break 27', 'CH4I BREAK', 'Chai  Break.']) assert.equal(nicknameFault(name), 'given_out', name);
  for (const name of ['Asha', 'Dickson K', 'Mzee wa Mtaa', "Ng'ang'a", 'Zoë 254', 'Queen B']) {
    assert.equal(nicknameFault(name), null, name);
    assert.equal(isRudeName(name), false, name);
  }
  for (const name of ['Nakumatt', 'Chiku Mama', 'Kumar', 'Peacock', 'Grape']) assert.equal(isRudeName(name), false, name);
  for (const name of ['Malaya 1', 'M a l a y a', 'MaLaaaya', 'Sh1t', 'k.u.m.a', 'Mr Fuuuck', 'xxmbo.roxx']) assert.equal(isRudeName(name), true, name);
  assert.equal(nicknameFault('Jo'), 'short');
  assert.equal(nicknameFault('A name of nineteen!'), 'long');
  assert.equal(nicknameFault('Asha 0712345678'), 'contact');
  assert.equal(nicknameFault('asha@mail'), 'contact');
  assert.equal(nicknameFault('asha.co.ke'), 'contact');
  assert.equal(nicknameFault('Аsha'), 'letters', 'the first letter is Cyrillic');
  assert.equal(nicknameFault('123 456'), 'letters');
  assert.equal(nicknameFault('Touch Grass HQ'), 'official');
  assert.equal(nicknameFault('ADM1N'), 'official');
}

{ // Marking: the server decides the points
  assert.equal(markDay(played('2026-12-30', 6))!.right, 6);
  assert.equal(markDay(played('2026-12-30', 0))!.points, 0);
  const q = buildDailyChallenge('2026-12-30');
  assert.equal(markDay(played('2026-12-30', 2))!.points, q[0].pointsWorth + q[1].pointsWorth + 25);
  assert.equal(markDay({ ...played('2026-12-30', 6), day: '2026-12-29' }), null, 'answers to another day');
  assert.equal(markDay({ day: '2026-12-30', picks: [] }), null);
  // Ten hard questions from Monday 4 January 2027. Days of the week before are still marked as they were played.
  assert.equal(markDay(played('2027-01-04', 10))!.right, 10);
  assert.equal(markDay(played('2027-01-04', 10))!.points, 6 * 200 + 4 * 250 + 45 * 25);
  assert.equal(markDay(played('2027-01-03', 6))!.right, 6);
  for (const junk of [null, 5, 'x', {}, { day: '2026-12-30', picks: [null, null, null, null, null, null] }]) assert.equal(markDay(junk), null);
}

{ // Joining, taken names, results, leaving
  const db = fakeDb();
  const w = new WeeklyPlayers(db, clock);
  const asha = made(w.join('  Asha   K ', [played('2026-12-28', 6), played('2026-12-30', 3), played('2026-12-27', 6), played('2027-01-02', 6)]));
  await settle();
  const row = db.saved.get(asha.id);
  assert.deepEqual(Object.keys(row).sort(), ['checked', 'days', 'id', 'keyHash', 'league', 'name', 'removed', 'reports', 'week'], 'a new field here may need a line on the privacy page');
  assert.deepEqual(Object.keys(row.days).sort(), ['2026-12-28', '2026-12-30'], 'not last week, and not the future');
  assert.ok(!JSON.stringify(row).includes(asha.key), 'the key itself is never stored');
  for (const copy of ['asha k', 'ASHA-K', 'A5ha K', 'Ashá k', 'AshaK']) assert.match(refused(w.join(copy, [])), /has that nickname/, copy);
  assert.match(refused(w.join('Chai Break', [])), /at random/);
  assert.match(refused(w.join('Malaya', [])), /do not allow/);
  assert.match(refused(w.join(undefined, [])), /at least 3/);

  assert.equal(w.owned(asha.id, 'wrong'), null);
  assert.equal(w.owned(asha.id, undefined), null);
  const player = w.owned(asha.id, asha.key)!;
  const before = player.days['2026-12-30'];
  w.addResults(player, [played('2026-12-30', 6), played('2026-12-29', 1)]);
  assert.equal(player.days['2026-12-30'], before, 'the first answers of a day stand');
  assert.equal(Object.keys(player.days).length, 3);

  made(w.join('Brian', []));
  const board = w.board(undefined, asha.id, asha.key);
  assert.deepEqual(board.rows.map((r) => [r.place, r.name]), [[1, 'Asha K'], [2, 'Brian']]);
  assert.equal(board.you!.place, 1);
  assert.equal(w.board(undefined).you, null);
  assert.ok(!JSON.stringify(w.board(undefined)).includes('keyHash'));

  assert.ok(w.remove(asha.id));
  await settle();
  assert.ok(!db.saved.has(asha.id), 'leaving deletes the entry');
  made(w.join('asha k', []));
}

{ // Reports and the admin
  const db = fakeDb();
  const w = new WeeklyPlayers(db, clock);
  const p = made(w.join('Shady name', []));
  w.report(p.id, '1.1.1.1');
  w.report(p.id, '1.1.1.1');
  w.report(p.id, '1.1.1.2');
  assert.equal(w.forAdmin()[0].reports, 2, 'each person counts once');
  assert.equal(w.board(1).rows[0].name, 'Shady name');
  w.report(p.id, '1.1.1.3');
  assert.equal(w.board(1).rows[0].name, null, 'hidden until somebody has looked');
  await settle();
  assert.ok(!JSON.stringify([...db.saved.values()]).includes('1.1.1'), 'who reported is not saved');
  w.decide(p.id, true);
  for (const ip of ['2', '3', '4']) w.report(p.id, ip);
  assert.equal(w.board(1).rows[0].name, 'Shady name', 'a checked name stays');
  w.decide(p.id, false);
  assert.equal(w.board(1).rows.length, 0);
  assert.equal(w.board(1, p.id, p.key).you!.removed, true);
  w.addResults(w.owned(p.id, p.key)!, [played('2026-12-30', 6)]);
  assert.deepEqual(w.owned(p.id, p.key)!.days, {});
  assert.match(refused(w.join('shady-name', [])), /has that nickname/, 'a name taken down cannot come back this week');
}

{ // Leagues
  const db = fakeDb();
  const w = new WeeklyPlayers(db, clock);
  const sizes = () => { const b = w.board(1); return Array.from({ length: b.leagues }, (_, i) => w.board(i + 1).rows.length); };
  const letters = 'bcdfghjkmnprtvwxyz';
  const word = (n: number) => [324, 18, 1].map((d) => letters[Math.floor(n / d) % 18]).join('');
  let n = 0;
  const add = () => made(w.join(`Za ${word(n++)}`, []));
  while (n < FIRST_SPLIT - 1) add();
  assert.deepEqual(sizes(), [59]);
  add();
  assert.deepEqual(sizes(), [30, 30], 'one list splits in two at sixty');
  while (n < 2 * LEAGUE_FULL - 1) add();
  assert.equal(sizes().length, 2);
  while (n < 400) {
    add();
    const all = sizes();
    assert.equal(all.reduce((a, b) => a + b, 0), n);
    assert.ok(Math.min(...all) >= 29 && Math.max(...all) <= LEAGUE_FULL, all.join());
  }
  assert.ok(sizes().length >= 8);
  await settle();
  await w.sync();
  assert.equal(db.saved.size, 400);
  assert.ok([...db.saved.values()].every((p) => w.board(p.league).rows.some((r) => r.id === p.id)), 'moves between leagues are saved');
}

{ // The week closes, and a database that is down loses nothing
  const db = fakeDb();
  const w = new WeeklyPlayers(db, clock);
  made(w.join('Before Monday', [played('2026-12-30', 6)]));
  assert.ok(w.countDay(played('2026-12-30', 4)));
  await settle();
  now = Date.parse('2027-01-03T20:59:00Z');
  await w.sync();
  assert.equal(db.saved.size, 1);
  now = Date.parse('2027-01-03T21:00:00Z');
  assert.equal(w.board(1).rows.length, 0, 'gone from the board at midnight');
  db.up = false;
  await w.sync();
  assert.equal(db.saved.size, 1);
  db.up = true;
  await w.sync();
  assert.equal(db.saved.size, 0, 'and from the database');
  assert.equal(db.days.size, 1);
  now += 5 * DAY;
  await w.sync();
  assert.equal(db.days.size, 0, 'the totals of a day go after a week');

  // A server that was off while the week closed wipes it when it starts.
  now = Date.parse('2027-01-06T18:00:00Z');
  const one = new WeeklyPlayers(db, clock);
  const p = made(one.join('Restarted', [played('2027-01-06', 6)]));
  await settle();
  const again = new WeeklyPlayers(db, clock);
  await again.sync();
  assert.equal(again.board(1, p.id, p.key).you!.name, 'Restarted');
  now += 7 * DAY;
  const later = new WeeklyPlayers(db, clock);
  await later.sync();
  assert.equal(db.saved.size, 0);
}

{ // Totals of a day
  now = Date.parse('2026-12-30T18:00:00Z');
  const db = fakeDb();
  db.up = false;
  const w = new WeeklyPlayers(db, clock);
  db.days.set('2026-12-30', { day: '2026-12-30', counts: [0, 0, 3] });
  assert.ok(w.countDay(played('2026-12-30', 2)));
  assert.ok(w.countDay(played('2026-12-30', 6)));
  assert.equal(w.countDay(played('2026-12-20', 6)), false);
  await settle();
  db.up = true;
  await w.sync();
  assert.deepEqual(db.days.get('2026-12-30'), { day: '2026-12-30', counts: [0, 0, 4, 0, 0, 0, 1] }, 'added to what was saved');
}

console.log('weekly: all checks passed');
