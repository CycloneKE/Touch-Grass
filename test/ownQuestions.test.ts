/**
 * A host's own questions: what may be sent, how they are played, and what others can see.
 *   npm test
 */
import assert from 'node:assert/strict';
import { GameEngine } from '../src/server/gameEngine.ts';
import { findBlockedWord } from '../src/server/moderation.ts';
import { OWN_DRAFT_ID, OwnDraftStore } from '../src/server/ownDrafts.ts';
import { buildCuratedDeck } from '../src/shared/decks.ts';
import { describeMix, normalizeSavedEvent } from '../src/shared/events.ts';
import {
  normalizeOwnCategory,
  OWN_DEFAULT_NAME,
  OWN_QUESTIONS_MAX,
  ownQuestionProblem,
  ownQuestionsToPrompts,
  type OwnCategory,
} from '../src/shared/ownQuestions.ts';
import type { PublicRoomState, RoundFormat } from '../src/shared/types.ts';

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; console.log('  ok:', msg); };

const family = (n: number): OwnCategory => ({
  name: 'The Family',
  questions: Array.from({ length: n }, (_, i) => ({
    prompt: `Family question ${i + 1}?`, answer: `Right ${i}`, wrong: ['Wrong a', 'Wrong b', 'Wrong c'],
  })),
});
const deal = (n: number, totalRounds: number, formats: RoundFormat[] | null) =>
  buildCuratedDeck({
    mode: 'big_room', occasion: 'family', energy: 'lit', totalRounds, spiceEnabled: false,
    formats, ownPrompts: ownQuestionsToPrompts(family(n)),
  });

console.log('\n# What can be sent');
ok(normalizeOwnCategory(null) === null && normalizeOwnCategory({ questions: [] }) === null, 'nothing written is nothing to play');
ok(normalizeOwnCategory({ name: ' ', questions: family(1).questions })?.name === OWN_DEFAULT_NAME, 'a category without a name gets one');
ok(normalizeOwnCategory(family(40))?.questions.length === OWN_QUESTIONS_MAX, 'no more questions than the longest game has rounds');
ok(ownQuestionProblem({ prompt: 'Q', answer: 'Nakuru', wrong: ['nakuru'] })?.includes('same'), 'two equal answers are refused, whatever the capitals');
ok(ownQuestionProblem({ prompt: 'Q', answer: 'A', wrong: [] }) !== null && ownQuestionProblem({ prompt: 'Q', answer: 'A', wrong: ['B'] }) === null, 'one wrong answer is enough');
ok(normalizeOwnCategory({ name: 'x', questions: [{ prompt: 'Q', answer: 'A', wrong: ['A'] }, null, 7, ...family(1).questions] })?.questions.length === 1, 'broken questions are left out');
ok(findBlockedWord('Who said SHIT first?') === 'shit', 'a rude word is found');
ok(findBlockedWord('What did we buy at Nakumatt?', 'Falafel', 'Kumaliza') === null, 'ordinary words that contain one are allowed');

console.log('\n# How they are played');
for (const [n, total, want] of [[4, 7, 7], [9, 5, 9], [12, 12, 12]] as const) {
  let good = true;
  for (let i = 0; i < 25; i++) {
    const deck = deal(n, total, ['kitendawili', 'kcpe_revenge', 'name_the_jam']);
    good &&= deck.length === want && deck.filter((q) => q.ownCategory).length === n && new Set(deck.map((q) => q.id)).size === want;
  }
  ok(good, `${n} questions in a ${total} round game: all played, ${want} rounds`);
}
ok(deal(3, 7, []).length === 3, 'with no categories chosen, only the written questions are played');
ok(describeMix(7, 6, 4) === '7 rounds: your 4 questions and 3 from the chosen categories.', 'the mix line counts them');
ok(describeMix(7, 0, 1) === '1 round, all from your question.', 'the mix line reads well for one question');

console.log('\n# In a room');
{
  const engine: any = new GameEngine();
  const messages: string[] = [];
  const host: any = { OPEN: 1, readyState: 1, send: (raw: string) => messages.push(raw) };
  const { code, hostSecret } = engine.createRoom({ formats: ['kitendawili', 'roots'], own: family(4), totalRounds: 5 });
  engine.handleSocketMessage(host, JSON.stringify({ type: 'host:attach', roomCode: code, hostSecret }));
  const state = () => JSON.parse(messages[messages.length - 1]).state as PublicRoomState;
  ok(state().ownCategory?.name === 'The Family' && state().ownCategory?.count === 4, 'the lobby shows the name and the number');
  ok(!messages.join('').includes('Family question'), 'the questions and answers are not sent out in the lobby');
}
{
  const engine = new GameEngine();
  const rooms = (engine as unknown as { rooms: Map<string, { formats: unknown; own: unknown }> }).rooms;
  const only = rooms.get(engine.createRoom({ formats: [], own: family(2) }).code)!;
  const plain = rooms.get(engine.createRoom({ formats: [], own: { questions: ['x'] } }).code)!;
  ok(Array.isArray(only.formats) && only.formats.length === 0, 'a room can play the written questions alone');
  ok(plain.formats === null && plain.own === null, 'a room without usable questions plays its pack as before');
}

console.log('\n# Saved with the event');
{
  const event = { id: 'e1', name: 'Christmas', formats: [], totalRounds: 7, own: family(2) };
  ok(normalizeSavedEvent(event)?.own?.questions.length === 2, 'an event keeps its questions, even without categories');
  ok(normalizeSavedEvent({ ...event, own: undefined }) === null, 'an event with neither cannot be saved');
  ok(normalizeSavedEvent({ ...event, own: undefined, formats: ['roots'] })?.own === null, 'events saved before this still open');
}

console.log('\n# From the phone to the TV');
{
  const store = new OwnDraftStore();
  const id = 'a'.repeat(32);
  ok(OWN_DRAFT_ID.test(id) && !OWN_DRAFT_ID.test('abc'), 'only a full link is accepted');
  ok(store.get(id).version === 0 && store.get(id).category === null, 'an unused link is empty');
  const first = store.put(id, family(1), 1000);
  const second = store.put(id, family(2), 1000);
  ok(second.version > first.version && store.get(id, 1000).category?.questions.length === 2, 'the newest questions win, even within the same moment');
  ok(store.get(id, 1000 + 7 * 60 * 60 * 1000).category === null, 'a link is forgotten after a few hours');
  for (let i = 0; i < 1001; i++) store.put(i.toString(16).padStart(32, '0'), family(1), 2000);
  ok(store.get(id, 2000).category === null, 'the server keeps a limited number of links');
}

console.log(`\n${passed} passed`);
process.exit(0);
