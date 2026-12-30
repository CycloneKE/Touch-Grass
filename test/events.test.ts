/**
 * Event setup: category mixes, saved events and what the server accepts.
 *   npm test
 */
import assert from 'node:assert/strict';
import { CATEGORY_GROUPS } from '../src/shared/categoryGroups.ts';
import { GameEngine } from '../src/server/gameEngine.ts';
import { HostAccountStore, type HostAccount } from '../src/server/hostAccounts.ts';
import { readDeviceEvents, removeDeviceEvent, writeDeviceEvent } from '../src/lib/savedEvents.ts';
import { buildCuratedDeck } from '../src/shared/decks.ts';
import {
  DEFAULT_ROUNDS,
  describeMix,
  EVENT_CATEGORIES,
  EVENT_NAME_MAX,
  EVENT_TEMPLATES,
  MAX_ROUNDS,
  MAX_SAVED_EVENTS,
  normalizeFormats,
  normalizeRounds,
  normalizeSavedEvent,
  roundChoices,
  uniqueEventName,
  type EventSetup,
  type SavedEvent,
} from '../src/shared/events.ts';
import { FORMAT_META, type RoundFormat } from '../src/shared/types.ts';

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; console.log('  ok:', msg); };

const deal = (e: Pick<EventSetup, 'formats' | 'totalRounds'> & Partial<EventSetup> & { recentIds?: string[] }) =>
  buildCuratedDeck({
    mode: e.mode ?? 'big_room',
    occasion: e.occasion ?? 'squad',
    energy: e.energy ?? 'lit',
    difficulty: e.difficulty,
    totalRounds: e.totalRounds,
    spiceEnabled: false,
    formats: e.formats,
    recentIds: e.recentIds,
  });
const countOf = (deck: { format: string }[]) => {
  const n: Record<string, number> = {};
  for (const q of deck) n[q.format] = (n[q.format] ?? 0) + 1;
  return n;
};

console.log('\n# Mixes');
ok(EVENT_CATEGORIES.length === Object.keys(FORMAT_META).length && new Set(EVENT_CATEGORIES).size === EVENT_CATEGORIES.length,
  'every round in the game can be chosen, once');
for (const t of EVENT_TEMPLATES) {
  let good = true;
  for (let i = 0; i < 25; i++) {
    const deck = deal(t);
    const n = countOf(deck);
    good &&= deck.length === t.totalRounds
      && new Set(deck.map((q) => q.id)).size === deck.length
      && deck.every((q) => t.formats.includes(q.format))
      && (t.totalRounds < t.formats.length || t.formats.every((f) => n[f] >= 1));
    if (t.difficulty === 'easy') good &&= deck.every((q) => q.format === 'icebreaker' || q.tier !== 'ngumu');
  }
  ok(good, `${t.name}: full game, no repeats, only and all of its own categories`);
}
{
  let fair = true;
  for (let i = 0; i < 50; i++) {
    const n = countOf(deal({ formats: ['county_clash', 'kitendawili', 'think_twice'], totalRounds: 12 }));
    fair &&= Math.max(...Object.values(n)) <= 5 && n.kitendawili >= 2 && n.think_twice >= 2 && n.county_clash >= n.think_twice;
  }
  ok(fair, 'a large category gets a little more, and never takes over');
}
{
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) deal({ formats: EVENT_CATEGORIES, totalRounds: 5 }).forEach((q) => seen.add(q.format));
  ok(seen.size === EVENT_CATEGORIES.length, 'with more categories than rounds, each one gets its chance');
}
for (const f of EVENT_CATEGORIES) {
  for (const mode of ['couples', 'squad', 'big_room'] as const) {
    // Couples start from 24 questions, so that length stays on offer if they play one category only.
    const most = mode === 'couples' ? 24 : 20;
    assert.equal(deal({ formats: [f], totalRounds: most, mode }).length, most, `${f} alone fills ${most} rounds for ${mode}`);
  }
}
ok(true, 'any single category fills the longest game, for every group size');

console.log('\n# Repeats');
for (const t of EVENT_TEMPLATES) {
  let first = Infinity;
  for (let run = 0; run < 3; run++) {
    const shown: string[] = [];
    let games = 0;
    while (games < 60) {
      const deck = deal({ ...t, recentIds: shown }).flatMap((q) => (q.twin ? [q, q.twin] : [q]));
      if (deck.some((q) => shown.includes(q.id))) break;
      shown.push(...deck.map((q) => q.id));
      games += 1;
    }
    first = Math.min(first, games);
  }
  ok(first >= (t.id === 'marathon' ? 8 : t.mode === 'couples' ? 10 : 15), `${t.name}: ${first} games of ${t.totalRounds} rounds before the first repeat`);
}
{
  const shown: string[] = [];
  let games = 0;
  while (games < 60) {
    const deck = deal({ formats: ['guess_reference'], totalRounds: 12, recentIds: shown });
    if (deck.some((q) => shown.includes(q.id))) break;
    shown.push(...deck.map((q) => q.id));
    games += 1;
  }
  ok(games >= 5, `Guess the Reference on its own: ${games} games of 12 rounds before the first repeat`);
}

console.log('\n# Lengths');
ok(EVENT_TEMPLATES.every((t) => t.totalRounds >= t.formats.length), 'every ready-made event has room for all its categories');
ok(roundChoices(24, true).join() === '12,16,24,32', 'couples choose 3, 4, 6 or 8 rounds of four questions');
ok(roundChoices(12).join() === '7,12,15,20,30,50' && roundChoices(10).join() === '7,10,12,15,20,30,50', 'an event with another length keeps it on offer');
ok(normalizeRounds(undefined) === DEFAULT_ROUNDS && normalizeRounds(99) === MAX_ROUNDS && normalizeRounds(1) === 3 && normalizeRounds('x') === DEFAULT_ROUNDS,
  'a wrong length is corrected');

console.log('\n# Rooms');
{
  const engine: any = new GameEngine();
  const host: any = { OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); } };
  const phone: any = { ...host, sent: [] };
  const { code, hostSecret } = engine.createRoom({ mode: 'squad', formats: ['roots', 'nonsense', 'roots'], eventName: '  Shosh   at 80 ', totalRounds: 5 });
  const room = engine.rooms.get(code);
  ok(room.formats.length === 1 && room.eventName === 'Shosh at 80', 'the server cleans the categories and the name');
  const send = (ws: any, m: object) => engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...m }));
  send(host, { type: 'host:attach', hostSecret });
  send(phone, { type: 'host:update_config', hostSecret: 'wrong', formats: ['kitendawili'] });
  ok(room.formats[0] === 'roots', 'only the host can change the categories');
  send(host, { type: 'host:update_config', hostSecret, formats: ['kitendawili', 'think_twice'] });
  send(host, { type: 'host:update_config', hostSecret, formats: [] });
  ok(room.formats.length === 2, 'the host can change them in the lobby, but not to nothing');
  send(host, { type: 'host:update_config', hostSecret, difficulty: 'hard' });
  ok(room.formats.length === 2, 'changing something else keeps them');
  send(phone, { type: 'player:join', name: 'Asha' });
  send(host, { type: 'host:start_game', hostSecret });
  ok(room.deck.length === 5 && room.deck.every((q: any) => ['kitendawili', 'think_twice'].includes(q.format)), 'the game plays the chosen categories');
  engine.clearRoomTimer(room);
  const plain = engine.rooms.get(engine.createRoom({ packId: 'roots' }).code);
  ok(plain.formats === null && plain.packId === 'roots', 'packs still work as before');
}

console.log('\n# Saving');
const event = (id: string, name = 'Chama'): SavedEvent => normalizeSavedEvent({
  id, name, formats: ['roots'], totalRounds: 7, difficulty: 'easy', mode: 'squad', occasion: 'family', energy: 'chill', savedAt: 1,
})!;
{
  const map = new Map<string, string>();
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
  writeDeviceEvent(event('a'), storage);
  writeDeviceEvent(event('a', 'Chama 2'), storage);
  ok(readDeviceEvents(storage).length === 1 && readDeviceEvents(storage)[0].name === 'Chama 2', 'saving again updates the same event');
  for (let i = 1; i < MAX_SAVED_EVENTS; i++) writeDeviceEvent(event(`e${i}`), storage);
  ok(writeDeviceEvent(event('one-more'), storage) !== null, 'a full list says so');
  ok(writeDeviceEvent(event('a', 'Renamed'), storage) === null, 'an event in a full list can still be changed');
  removeDeviceEvent('a', storage);
  ok(!readDeviceEvents(storage).some((e) => e.id === 'a'), 'deleting removes it');
  map.set('tg_saved_events_v1', '{broken');
  ok(readDeviceEvents(storage).length === 0, 'damaged storage does not break the screen');
}
{
  const db = new Map<string, HostAccount>();
  const persistence = {
    loadHostAccounts: async () => structuredClone([...db.values()]),
    saveHostAccount: async (a: HostAccount) => void db.set(a.id, structuredClone(a)),
  };
  const me = { id: '1', provider: 'google', displayName: 'Test', email: null };
  const store = new HostAccountStore(persistence);
  const mine = store.getOrCreate(me).id;
  const other = store.getOrCreate({ ...me, id: '2' }).id;
  store.saveEvent(mine, event('a'));
  const restarted = new HostAccountStore(persistence);
  await restarted.load();
  ok(restarted.listEvents(mine).length === 1, 'account events survive a restart');
  ok(restarted.listEvents(other).length === 0, 'another host does not see them');
  restarted.deleteEvent(other, 'a');
  ok(restarted.listEvents(mine).length === 1, 'and cannot delete them');
  for (let i = 1; i < MAX_SAVED_EVENTS; i++) restarted.saveEvent(mine, event(`e${i}`));
  ok(!restarted.saveEvent(mine, event('one-more')), 'an account has the same limit');
}

console.log('\n# Names and wording');
ok(normalizeFormats(['x']) === null && normalizeFormats('roots') === null, 'no real category means no mix');
ok(normalizeSavedEvent({ ...event('a'), energy: 'savage' })!.energy === 'lit', 'a saved event cannot skip the 18+ check');
ok(normalizeSavedEvent({ ...event('a'), id: '../x' }) === null, 'odd ids are refused');
ok(uniqueEventName('Pub quiz', ['pub quiz', 'Pub quiz 2']) === 'Pub quiz 3', 'a repeated name gets a number');
ok(uniqueEventName('x'.repeat(EVENT_NAME_MAX), ['x'.repeat(EVENT_NAME_MAX)]).length === EVENT_NAME_MAX, 'and stays within the limit');
ok(describeMix(5, 8).includes('5 of your 8') && describeMix(7, 1).endsWith('1 category.'), 'the summary matches the mix');
ok(describeMix(50, 1, 0, false, 29).startsWith('Up to 29 questions.'), 'a small category does not promise more than it has');
const unused: RoundFormat[] = EVENT_CATEGORIES.filter((f) => !EVENT_TEMPLATES.some((t) => t.formats.includes(f)));
ok(unused.length === 0, 'every category is in at least one ready-made event');

const grouped = CATEGORY_GROUPS.flatMap((g) => g.formats);
ok(
  grouped.length === EVENT_CATEGORIES.length && EVENT_CATEGORIES.every((f) => grouped.includes(f)),
  'every category is on the setup screen exactly once'
);

console.log(`\n${passed} passed`);
process.exit(0);
