/**
 * Questions must not come back while there are new ones: across rooms, hosts and phones.
 *   npm test
 */
import assert from 'node:assert/strict';
import { GameEngine } from '../src/server/gameEngine.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { buildCuratedDeck } from '../src/shared/decks.ts';
import { EVENT_CATEGORIES, EVENT_TEMPLATES } from '../src/shared/events.ts';
import { REFERENCE_DECK } from '../src/shared/referenceDeck.ts';
import { mergeSeen, noteSeen, pickFresh, SAME_QUESTION, sameQuestion } from '../src/shared/repeats.ts';

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; console.log('  ok:', msg); };
const marathon = EVENT_TEMPLATES.find((t) => t.id === 'marathon')!;

console.log('\n# Lists put together');
{
  const phones = new Map<string, number>();
  noteSeen(phones, ['a', 'b', 'c']);
  noteSeen(phones, ['c', 'd', 'a']);
  ok(mergeSeen(['b', 'e'], phones).slice(-3).sort().join() === 'a,c,e', 'the newest on any device counts as newest');
  ok(new Set(mergeSeen(['b', 'e'], phones)).size === 5, 'every question is listed once');
  noteSeen(phones, Array.from({ length: 9000 }, (_, i) => `x${i}`));
  ok(phones.size <= 4000, 'a faulty phone cannot fill the memory');
}

console.log('\n# The same question in two categories');
{
  const ids = new Set(getPackPrompts('all_star').map((p) => p.id));
  const listed = SAME_QUESTION.flat();
  ok(listed.every((id) => ids.has(id)) && new Set(listed).size === listed.length, 'every listed question exists, once');
  const deal = (recentIds: string[] = []) => buildCuratedDeck({ ...marathon, spiceEnabled: false, recentIds });
  let clean = true;
  for (let i = 0; i < 60; i++) {
    const deck = new Set(deal().map((q) => q.id));
    clean &&= ![...deck].some((id) => deck.has(sameQuestion(id) ?? ''));
  }
  ok(clean, 'never both in one game');
  const firsts = SAME_QUESTION.map(([a]) => a);
  let later = true;
  for (let i = 0; i < 60; i++) later &&= !deal(firsts).some((q) => listed.includes(q.id));
  ok(later, 'nor in the next game');
}

console.log('\n# Friends taking turns to host');
{
  const engine: any = new GameEngine();
  const names = ['Asha', 'Brian', 'Chebet', 'Dan'];
  const memory = new Map(names.map((n) => [n, [] as string[]]));
  const socket = () => ({ OPEN: 1, readyState: 1, send() {}, close() {} }) as any;
  const night = new Set<string>();
  let repeats = 0;
  let stranger = 0;
  for (let game = 0; game < 8; game++) {
    const { code, hostSecret } = engine.createRoom({ mode: 'squad', formats: EVENT_CATEGORIES, totalRounds: 12 });
    const room = engine.rooms.get(code);
    const say = (ws: any, m: object) => engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...m }));
    const screen = socket(); // a browser that has never been used
    say(screen, { type: 'host:attach', hostSecret });
    for (const n of names) {
      const ws = socket();
      say(ws, { type: 'player:join', name: n });
      say(ws, { type: 'player:remember', recentIds: memory.get(n) });
    }
    say(socket(), { type: 'player:remember', recentIds: ['not-a-player'] });
    if (room.phoneSeen.has('not-a-player')) stranger += 1;
    say(screen, { type: 'host:start_game', hostSecret, recentIds: [] });
    engine.clearRoomTimer(room);
    for (const q of room.deck) {
      if (night.has(q.id)) repeats += 1;
      night.add(q.id);
      for (const n of names) memory.get(n)!.push(q.id);
    }
  }
  ok(repeats === 0 && night.size === 96, 'eight games on eight new screens: no question comes back');
  ok(stranger === 0, 'only players in the room are listened to');
}

console.log('\n# Marathon');
for (const difficulty of ['easy', 'mixed', 'hard'] as const) {
  let good = true;
  for (let i = 0; i < 20; i++) {
    const deck = buildCuratedDeck({ ...marathon, difficulty, spiceEnabled: false });
    good &&= deck.length === 50 && new Set(deck.map((q) => q.id)).size === 50
      && new Set(deck.map((q) => q.format)).size === EVENT_CATEGORIES.length
      && deck.every((q, n) => q.format !== deck[n - 1]?.format);
  }
  ok(good, `${difficulty}: 50 different questions, every category, never two of a kind in a row`);
}

console.log('\n# Games played alone');
{
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) seen.push(...pickFresh(REFERENCE_DECK, 10, seen).map((q) => q.id));
  ok(new Set(seen).size === 60, 'Guess the Reference shows all 60 before one comes back');
  ok(pickFresh(REFERENCE_DECK, 10, seen).every((q) => seen.indexOf(q.id) < 12), 'and then the ones seen longest ago');
}

console.log(`\n${passed} passed`);
process.exit(0);
