/**
 * Couples: the questions, how much of a game is about the two people, and the live
 * "guess my answer" round.
 *   npm test
 */
import assert from 'node:assert/strict';
import { computeAwards } from '../src/components/RecapCardModal.tsx';
import { GameEngine } from '../src/server/gameEngine.ts';
import { COUPLE_DECK, coupleRounds } from '../src/shared/coupleDeck.ts';
import { getPackPrompts, packForMode } from '../src/shared/curatedPacks.ts';
import { buildCuratedDeck, type DeckParams } from '../src/shared/decks.ts';
import { EVENT_TEMPLATES } from '../src/shared/events.ts';
import { icebreakerRule, scoreIcebreaker } from '../src/shared/icebreakerRules.ts';

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; console.log('  ok:', msg); };
const ids = (bad: { id: string }[]) => bad.map((q) => q.id).join(', ') || 'none';

console.log('\n# The questions');
{
  ok(new Set(COUPLE_DECK.map((q) => q.id)).size === COUPLE_DECK.length, `${COUPLE_DECK.length} couple questions, each with its own id`);
  const text = (q: (typeof COUPLE_DECK)[number]) => [q.prompt, q.swahiliPrompt, q.culturalNote, q.swahiliCulturalNote, ...(q.options ?? []), ...(q.swahiliOptions ?? [])];
  const blank = COUPLE_DECK.filter((q) => text(q).some((t) => !t?.trim()));
  ok(blank.length === 0, `every one is written in English and Kiswahili (${ids(blank)})`);
  const long = COUPLE_DECK.filter((q) => q.prompt.length > 100 || (q.options ?? []).some((o) => o.length > 34));
  ok(long.length === 0, `questions and choices are short enough to read twice (${ids(long)})`);
  const uneven = COUPLE_DECK.filter((q) => {
    const want = { know_me: 4, couple_match: 4, would_you_rather: 2, dare_story: 2, most_likely: 0 }[q.icebreakerSubType!];
    return [q.options ?? [], q.swahiliOptions ?? []].some((o) => o.length !== want || new Set(o).size !== want);
  });
  ok(uneven.length === 0, `each kind has the right number of different choices (${ids(uneven)})`);
  const assumes = COUPLE_DECK.filter((q) => /\b(husband|wife|your kids|your children|boyfriend|girlfriend)\b/i.test(text(q).join(' ')));
  ok(assumes.length === 0, `none assumes a marriage, children or who is a man or a woman (${ids(assumes)})`);
  ok(!COUPLE_DECK.some((q) => text(q).join(' ').includes('—')), 'no long dashes');
}

console.log('\n# How much of a game is about the couple');
const date = EVENT_TEMPLATES.find((t) => t.id === 'date')!;
const isCouple = (q: { id: string }) => COUPLE_DECK.some((c) => c.id === q.id);
const deal = (params: Partial<DeckParams>, games = 80) => Array.from({ length: games }, () => buildCuratedDeck({
  mode: 'couples', occasion: 'couples', energy: 'lit', totalRounds: 10, spiceEnabled: false, ...params,
}));
{
  const night = deal({ formats: date.formats, totalRounds: date.totalRounds });
  ok(night.every((d) => d.length === 10 && d.filter(isCouple).length === coupleRounds(10)), 'Date night: 6 of 10 rounds are about the couple');
  ok(night.every((d) => new Set(d.map((q) => q.format)).size === date.formats.length), 'Date night: every other chosen category still gets a round');
  const quick = deal({ totalRounds: 7 });
  ok(quick.every((d) => d.length === 7 && d.filter(isCouple).length === coupleRounds(7)), 'a quick couples game: 4 of 7');
  ok(night.every((d) => d[9].icebreakerSubType === 'know_me'), 'the double-points finale is always "Guess my answer"');
  ok(night.every((d) => new Set(d.filter(isCouple).map((q) => q.icebreakerSubType)).size >= 4), 'four kinds of couple round in one evening');
  ok([...night, ...quick].every((d) => d.every((q) => !q.isSpicy)), 'no spicy question unless both asked for it');
  ok(deal({ formats: date.formats, spiceEnabled: true }).every((d) => d.filter((q) => q.isSpicy).length >= 2), 'when both ask, at least two come up');
  ok(deal({ formats: ['think_twice', 'mama_mboga'] }).every((d) => !d.some(isCouple)), 'a host who leaves them out gets none');
  const pack = getPackPrompts('just_us_two');
  ok(deal({ packItems: pack, totalRounds: 20 }, 20).every((d) => d.length === 20 && d.every(isCouple)), 'the Just Us Two pack plays only couple questions');
  ok(packForMode('just_us_two', 'squad') === 'icebreakers_squad' && packForMode('just_us_two', 'couples') === 'just_us_two', 'a group that has the couples pack gets the group icebreakers');
  ok(deal({ mode: 'squad', occasion: 'squad' }).every((d) => !d.some(isCouple)), 'groups never get a couple question');

  let seen: string[] = [];
  let first = 0;
  for (let game = 1; game <= 30 && !first; game++) {
    const d = deal({ formats: date.formats, recentIds: seen }, 1)[0];
    if (d.some((q) => isCouple(q) && seen.includes(q.id))) first = game;
    seen = [...seen, ...d.map((q) => q.id)];
  }
  ok(first >= 12, `couple questions first repeat in game ${first}`);
}

console.log('\n# Scoring for two');
{
  const two = (kind: any, a: object, b: object) => scoreIcebreaker({
    kind, votes: [{ voterId: 'A', voterName: 'Amina', ...a }, { voterId: 'B', voterName: 'Brian', ...b }],
    options: ['Tea', 'Coffee', 'Juice', 'Water'], nameOf: (id) => (id === 'A' ? 'Amina' : 'Brian'), tierPoints: 200, multiplier: 1, sw: false, forTwo: true,
  });
  const one = two('know_me', { optionIndex: 0, guessIndex: 1 }, { optionIndex: 1, guessIndex: 2 });
  assert.deepEqual(one.awards.map((a) => [a.playerId, a.points]), [['A', 200]]);
  ok(one.headline === 'Amina knows Brian', 'only the one who guessed right scores');
  ok(one.tallies.map((t) => `${t.label} / ${t.detail}`).join(' | ') === 'Brian: Coffee / Amina guessed it | Amina: Tea / Brian guessed: Juice', 'the reveal shows each answer beside the guess');
  ok(two('know_me', { optionIndex: 0, guessIndex: 1 }, { optionIndex: 1, guessIndex: 0 }).awards.length === 2, 'both right, both score');
  ok(two('know_me', { optionIndex: 0 }, { optionIndex: 0 }).awards.length === 0, 'no guess, no points');
  ok(two('most_likely', { targetId: 'A' }, { targetId: 'A' }).awards.length === 2, 'me or you: agreeing pays both');
  ok(two('most_likely', { targetId: 'A' }, { targetId: 'B' }).awards.length === 0, 'me or you: disagreeing pays nobody');
  ok(two('would_you_rather', { optionIndex: 1 }, { optionIndex: 1 }).headline === 'You both picked: Coffee', 'this or that talks to two people, not to a room');
  for (const kind of ['know_me', 'most_likely', 'couple_match', 'would_you_rather', 'dare_story'] as const) {
    ok(!/room|bigger side|everyone else/i.test(icebreakerRule(kind, 150, false, 1, 'Amina', true)), `${kind}: the rule does not mention a room`);
  }
}

console.log('\n# In a live room');
{
  const engine: any = new GameEngine();
  const socket = (): any => ({ OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); } });
  const { code } = engine.createRoom({ mode: 'couples', totalRounds: 5 });
  const [a, b] = ['Amina', 'Brian'].map((name) => {
    const ws = socket();
    engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, type: 'player:join', name }));
    return { ws, id: ws.sent.find((m: any) => m.type === 'player:assigned').playerId as string };
  });
  const room = engine.rooms.get(code);
  const answer = (p: typeof a, msg: object) =>
    engine.handleSocketMessage(p.ws, JSON.stringify({ roomCode: code, type: 'player:submit_answer', playerId: p.id, ...msg }));
  room.deck = [COUPLE_DECK[0], COUPLE_DECK[1], COUPLE_DECK[2]];
  room.roundIndex = 0;
  engine.startRound(room);
  answer(a, { optionIndex: 9, partnerGuess: 1 });
  ok(!room.submissions.has(a.id), 'an answer that is not on the list is refused');
  answer(a, { optionIndex: 0, partnerGuess: 1 });
  ok(room.phase === 'QUESTION_ACTIVE', 'the round waits for the partner');
  const shown = JSON.stringify(b.ws.sent.filter((m: any) => m.type !== 'player:assigned').at(-1));
  ok(!shown.includes('partnerGuess') && !shown.includes('"optionIndex"'), 'nothing about the first answer reaches the partner early');
  answer(b, { optionIndex: 1, partnerGuess: 3 });
  ok(room.phase === 'ROUND_REVEAL' && room.players.get(a.id).score === 200 && room.players.get(b.id).score === 0, 'Amina guessed Brian and leads');
  engine.clearRoomTimer(room);
  room.roundIndex = 1;
  engine.startRound(room);
  answer(a, { skipped: true });
  answer(b, { optionIndex: 0, partnerGuess: 0 });
  ok(room.phase === 'ROUND_REVEAL' && !JSON.stringify(room.reveal).includes(room.shuffledOptions[0]), 'if one skips, the other answer stays private');
  engine.clearRoomTimer(room);
  const awards = computeAwards([...room.players.values()].map((p: any) => ({ ...p }))).awards;
  ok(awards[0].title === 'Knows Brian' && awards[0].name === 'Amina' && awards[0].detail === '1 of 1 answer guessed', 'the final screen says who knows whom');
}

console.log(`\n${passed} passed`);
process.exit(0);
