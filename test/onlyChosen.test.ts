/**
 * Somebody who chooses a category gets that category and nothing else, in every way of playing.
 *   npx tsx test/onlyChosen.test.ts
 */
import assert from 'node:assert/strict';
import { dealOffline } from '../src/lib/questions.ts';
import { dealDuel } from '../src/server/duels.ts';
import { GameEngine } from '../src/server/gameEngine.ts';
import { dealOnePhone, offlineSet } from '../src/server/onePhoneGames.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { DUEL_CATEGORIES } from '../src/shared/duel.ts';
import { EVENT_CATEGORIES, nameCategories } from '../src/shared/events.ts';
import { COUNTY_FACTS } from '../src/shared/countyFacts.ts';
import { MUSIC_CATALOG } from '../src/shared/musicCatalog.ts';
import { CURATED_PACKS, getCuratedPackMeta, packForMode } from '../src/shared/packList.ts';
import type { PromptItem, RoundFormat } from '../src/shared/types.ts';

const kinds = (deck: PromptItem[]) => [...new Set(deck.flatMap((p) => [p, ...(p.twin ? [p.twin] : [])]).map((p) => p.format))];
function only(deck: PromptItem[], chosen: readonly RoundFormat[], where: string) {
  assert.ok(deck.length > 0, `${where}: there are questions`);
  const strangers = kinds(deck).filter((f) => !chosen.includes(f));
  assert.deepEqual(strangers, [], `${where}: only ${chosen.join(', ')}`);
}

// 1. A hosted room, on a shared screen or on phones only, played to the end twice.
const engine: any = new GameEngine();
const socket = () => ({ OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); }, close() {} }) as any;
for (const onPhones of [false, true]) {
  for (const format of EVENT_CATEGORIES) {
    for (const difficulty of ['easy', 'hard'] as const) {
      const { code, hostSecret } = engine.createRoom({ mode: 'big_room', occasion: 'squad', energy: 'lit', formats: [format], totalRounds: 12, difficulty, onPhones });
      const room = engine.rooms.get(code);
      for (const name of ['Asha', 'Brian', 'Chebet']) {
        engine.handleSocketMessage(socket(), JSON.stringify({ type: 'player:join', roomCode: code, name, ...(onPhones && name === 'Asha' ? { hostSecret } : {}) }));
      }
      for (let game = 1; game <= 2; game++) {
        engine.startNewGame(room);
        // Each question may be swapped for one that suits the room better.
        for (; room.roundIndex < room.deck.length; room.roundIndex++) engine.learnFromRound(room, room.deck[room.roundIndex], 0);
        only(room.deck, [format], `room${onPhones ? ' on phones' : ''}, ${difficulty}, game ${game}`);
      }
      engine.clearRoomTimer(room);
      assert.equal(room.hostSecret, hostSecret);
    }
  }
}

// 2. Questions written with AI belong to the game they were written for, not to the next one.
{
  const { code, hostSecret } = engine.createRoom({ mode: 'big_room', formats: ['football'], totalRounds: 7 });
  const room = engine.rooms.get(code);
  const written = { id: 'ai-1', format: 'pub_nostalgia', prompt: 'Q', options: ['a', 'b', 'c', 'd'], correctIndex: 0, answer: 'a' } as PromptItem;
  engine.approveAiPromptsForRoom(code, hostSecret, [written]);
  engine.startNewGame(room);
  assert.ok(room.deck.some((p: PromptItem) => p.id === 'ai-1'), 'the host asked for it, so it is played');
  engine.startNewGame(room);
  only(room.deck, ['football'], 'the next game');
  engine.clearRoomTimer(room);
}

// 3. Pass the phone and the pub cup, with and without internet.
const live = { songs: MUSIC_CATALOG, countyFacts: COUNTY_FACTS };
const kept = offlineSet();
const party = { game: 'party', energy: 'lit', totalRounds: 12, spiceEnabled: false, musicTheme: 'kenya', musicEra: 'all' } as const;
for (const { id: packId } of CURATED_PACKS) {
  const { formats } = getCuratedPackMeta(packId);
  for (const mode of ['squad', 'couples'] as const) {
    if (packForMode(packId, mode) !== packId) continue;
    const ask = { ...party, packId, mode, occasion: mode };
    only(dealOnePhone(ask, live)!, formats, `pass the phone, ${packId}, ${mode}`);
    only(dealOffline(kept, ask, []), formats, `pass the phone offline, ${packId}, ${mode}`);
  }
  only(dealOnePhone({ game: 'cup', packId, count: 7 }, live)!, formats, `cup, ${packId}`);
  only(dealOffline(kept, { game: 'cup', packId, count: 7 }, []), formats, `cup offline, ${packId}`);
}
const noFootball = kept.filter((p) => p.format !== 'football');
assert.deepEqual(dealOffline(noFootball, { ...party, packId: 'football', mode: 'squad', occasion: 'squad' }, []), [], 'no game rather than another category');
assert.deepEqual(dealOffline(noFootball, { game: 'cup', packId: 'football', count: 3 }, []), []);

// 4. The friend duel.
for (const category of DUEL_CATEGORIES) only(dealDuel([category], 20, []), [category], 'duel');

// 5. A question is filed under what it is about.
for (const p of getPackPrompts('all_star')) {
  if (/Sport/.test(p.category ?? '')) assert.equal(p.format, 'sports', `${p.id} is about sport`);
}
const SPORT = /olympi|marathon|world record|rugby|harambee stars|premier league|world cup|boxer|cricket/i;
const ANY_TOPIC: RoundFormat[] = ['sports', 'football', 'una_uhakika', 'bluff_facts', 'think_twice', 'icebreaker'];
/** Read by a person: food given to champions, and a World Cup song. */
const FINE = ['ke-14', 'jam-gl-7'];
const misplaced = getPackPrompts('all_star').filter((p) => !ANY_TOPIC.includes(p.format) && SPORT.test(p.prompt) && !FINE.includes(p.id));
assert.deepEqual(misplaced.map((p) => `${p.id} in ${p.format}`), [], 'sport belongs in Sports Legends or Football');

// 6. The host reads what was chosen.
assert.equal(nameCategories(['football']), 'Football only');
assert.equal(nameCategories(['football', 'sports', 'movies']), 'Football, Sports Legends and Movies & Series');
assert.equal(nameCategories(EVENT_CATEGORIES), `${EVENT_CATEGORIES.length} categories`);

console.log('onlyChosen: all checks passed');
process.exit(0);
