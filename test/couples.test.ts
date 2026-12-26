/**
 * Couples: the questions, how much of a game is about the two people, and the live
 * "guess my answer" round.
 *   npm test
 */
import assert from 'node:assert/strict';
import { computeAwards } from '../src/components/RecapCardModal.tsx';
import { GameEngine } from '../src/server/gameEngine.ts';
import { COUPLE_DECK } from '../src/shared/coupleDeck.ts';
import { COUPLE_ROUND_CHOICES, COUPLE_ROUND_SIZE, coupleRoundKind, coupleRoundsOf, planCoupleRounds, roundResultLine } from '../src/shared/coupleRounds.ts';
import { getPackPrompts, packForMode } from '../src/shared/curatedPacks.ts';
import { buildCuratedDeck, type DeckParams } from '../src/shared/decks.ts';
import { EVENT_TEMPLATES } from '../src/shared/events.ts';
import { icebreakerRule, scoreIcebreaker } from '../src/shared/icebreakerRules.ts';
import type { PromptItem } from '../src/shared/types.ts';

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

console.log('\n# The rounds of a couples game');
const date = EVENT_TEMPLATES.find((t) => t.id === 'date')!;
const isCouple = (q: { id: string }) => COUPLE_DECK.some((c) => c.id === q.id);
const deal = (params: Partial<DeckParams>, games = 80) => Array.from({ length: games }, () => buildCuratedDeck({
  mode: 'couples', occasion: 'couples', energy: 'lit', totalRounds: 24, spiceEnabled: false, ...params,
}));
const allIds = (d: PromptItem[]) => d.flatMap((q) => (q.twin ? [q.id, q.twin.id] : [q.id]));
const roundsOf = (d: PromptItem[]) => coupleRoundsOf(d, 'couples')!;
{
  ok(date.totalRounds === 24, 'Date night has 24 questions');
  const night = deal({ formats: date.formats, totalRounds: date.totalRounds });
  ok(night.every((d) => d.length === 24 && new Set(allIds(d)).size === 36), 'each partner has 24 questions, 12 of them theirs alone, and none comes twice in one game');
  const ownEach = ['quiz', 'would_you_rather', 'know_me'];
  ok(night.every((d) => d.every((q) => Boolean(q.twin) === ownEach.includes(coupleRoundKind(q)))), 'both get different questions, except where they must agree or take turns');
  ok(night.every((d) => d.every((q) => !q.twin || (q.twin.format === q.format && q.twin.options!.length === q.options!.length && (q.format === 'icebreaker' || q.twin.tier === q.tier)))),
    'the two questions are of the same kind, and quiz questions are just as hard');
  ok(night.every((d) => roundsOf(d).map((r) => `${r.kind} ${r.size}`).join() === 'most_likely 4,quiz 4,would_you_rather 4,dare_story 4,couple_match 4,know_me 4'),
    'six rounds of four, every one a different kind, and Guess my answer decides it');
  ok(night.every((d) => new Set(d.map((q) => q.format)).size === date.formats.length), 'Head to head uses every other chosen category');
  for (const n of COUPLE_ROUND_CHOICES) {
    const some = deal({ totalRounds: n * COUPLE_ROUND_SIZE }, 40);
    ok(some.every((d) => d.length === n * COUPLE_ROUND_SIZE && roundsOf(d).length === n && roundsOf(d).at(-1)!.kind === 'know_me'), `${n} rounds: full, and the decider comes last`);
  }
  for (let n = 3; n <= 32; n++) {
    for (const quiz of [true, false]) {
      const plan = planCoupleRounds(n, quiz);
      assert.equal(plan.reduce((sum, r) => sum + r.size, 0), n);
      assert.ok(plan.every((r, i) => r.kind !== plan[i + 1]?.kind), `${n}: two rounds of one kind in a row`);
      assert.ok(plan.every((r) => r.kind !== 'dare_story' || r.size % 2 === 0), `${n}: both must be on the spot equally often`);
    }
  }
  ok(true, 'any length adds up, never the same kind twice in a row, and turns are even');
  ok(night.every((d) => d.every((q) => !q.isSpicy)), 'no spicy question unless both asked for it');
  ok(deal({ formats: date.formats, spiceEnabled: true }).every((d) => { const n = d.filter((q) => q.isSpicy).length; return n >= 2 && n <= 3; }), 'when both ask, two or three come up');
  ok(deal({ formats: ['think_twice', 'mama_mboga'] }).every((d) => !d.some(isCouple) && coupleRoundsOf(d, 'couples') === null), 'a host who leaves them out gets an ordinary quiz');
  const pack = getPackPrompts('just_us_two');
  ok(deal({ packItems: pack }, 40).every((d) => d.length === 24 && d.every(isCouple) && roundsOf(d).length === 6), 'the Just Us Two pack: six rounds, only couple questions');
  ok(packForMode('just_us_two', 'squad') === 'icebreakers_squad' && packForMode('just_us_two', 'couples') === 'just_us_two', 'a group that has the couples pack gets the group icebreakers');
  ok(deal({ mode: 'squad', occasion: 'squad' }).every((d) => !d.some(isCouple) && coupleRoundsOf(d, 'squad') === null), 'groups never get a couple question or these rounds');

  const own = Array.from({ length: 3 }, (_, i) => ({ ...getPackPrompts('all_star').filter((q) => q.format === 'kitendawili')[i], id: `own-${i}`, ownCategory: 'Us' }));
  ok(deal({ formats: date.formats, ownPrompts: own }, 30).every((d) => d.length === 24 && roundsOf(d).at(-2)!.kind === 'own' && roundsOf(d).at(-2)!.size === 3 && roundsOf(d).at(-1)!.kind === 'know_me'),
    'questions the host wrote become a round of their own, before the last');

  let first = Infinity;
  for (let run = 0; run < 3; run++) {
    let seen: string[] = [];
    let games = 0;
    while (games < 30) {
      const d = deal({ formats: date.formats, recentIds: seen }, 1)[0];
      if (allIds(d).some((id) => id.startsWith('couple-') && seen.includes(id))) break;
      seen = [...seen, ...allIds(d)];
      games += 1;
    }
    first = Math.min(first, games);
  }
  ok(first >= 10, `${first} full Date nights before a couple question comes back`);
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
  assert.deepEqual(two('would_you_rather', { optionIndex: 0, guessIndex: 0 }, { optionIndex: 1, guessIndex: 0 }).awards.map((a) => [a.playerId, a.points]), [['B', 100]]);
  ok(true, 'this or that: only the partner who called it right scores, 100 points');
  for (const kind of ['know_me', 'most_likely', 'couple_match', 'would_you_rather', 'dare_story'] as const) {
    ok(!/room|bigger side|everyone else/i.test(icebreakerRule(kind, 150, false, 1, 'Amina', true)), `${kind}: the rule does not mention a room`);
  }

  ok(roundResultLine('quiz', 2, ['Amina'], false) === 'Round 2 goes to Amina' && roundResultLine('quiz', 2, ['Amina', 'Brian'], false) === 'Round 2 is a draw'
    && roundResultLine('most_likely', 1, ['Amina', 'Brian'], false) === 'Round 1: you scored as a team', 'the result of a round reads well');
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
  // A question each.
  const quiz = getPackPrompts('all_star').filter((q) => q.format === 'think_twice');
  const reset = () => { for (const p of room.players.values()) { p.score = 0; p.streak = 0; } room.roundIndex = 0; };
  const view = (id?: string) => engine.toPublicState(room, id);
  room.deck = [{ ...COUPLE_DECK[0], twin: COUPLE_DECK[1] }, { ...quiz[0], twin: quiz[1] }];
  reset();
  engine.startRound(room);
  ok(view(a.id).currentPrompt.id === COUPLE_DECK[0].id && view(b.id).currentPrompt.id === COUPLE_DECK[1].id, 'each phone shows its own question');
  ok(view(a.id).partnerPrompt.prompt === COUPLE_DECK[1].prompt && view(b.id).partnerPrompt.prompt === COUPLE_DECK[0].prompt, 'and has the partner’s question for the guess');
  ok(view().currentPrompt.id === COUPLE_DECK[0].id && view().promptOwners.join() === [a.id, b.id].join(), 'the shared screen knows whose is whose');
  answer(a, { optionIndex: 0, partnerGuess: 2 });
  answer(b, { optionIndex: 2, partnerGuess: 3 });
  ok(room.players.get(a.id).score === 200 && room.players.get(b.id).score === 0, 'a guess is checked against the partner’s own question');
  ok(room.reveal.partners.map((p: any) => `${p.name}: ${p.answer}`).join() === `Amina: ${COUPLE_DECK[0].options![0]},Brian: ${COUPLE_DECK[1].options![2]}`, 'the reveal shows each question with its answer');
  engine.clearRoomTimer(room);
  reset();
  room.roundIndex = 1;
  room.results = [];
  engine.startRound(room);
  answer(a, { optionIndex: room.shuffledCorrectIndex });
  answer(b, { optionIndex: (room.twin.correctIndex + 1) % room.twin.options.length });
  ok(room.players.get(a.id).score > 0 && room.players.get(b.id).score === 0 && room.reveal.correctAnswer === 'Amina got it', 'head to head marks each against their own question');
  ok(room.results.map((r: any) => `${r.prompt.id} ${r.right}/${r.answers}`).join() === `${quiz[0].id} 1/1,${quiz[1].id} 0/1`, 'each question learns only from the partner who had it');
  engine.clearRoomTimer(room);
  for (const p of room.players.values()) p.stats.partnerGuesses = p.stats.partnerRight = 0;

  // A whole game: two rounds, the scores only between them.
  room.deck = [
    ...COUPLE_DECK.filter((q) => q.icebreakerSubType === 'would_you_rather').slice(0, 2),
    ...COUPLE_DECK.filter((q) => q.icebreakerSubType === 'know_me').slice(4, 6),
  ];
  for (const p of room.players.values()) { p.score = 0; p.stats.roundsWon = 0; }
  room.roundIndex = 0;
  engine.startRound(room);
  const host = socket();
  const next = () => engine.handleSocketMessage(host, JSON.stringify({ roomCode: code, type: 'host:next_step', hostSecret: room.hostSecret }));
  const both = (aRight: boolean, bRight: boolean) => {
    answer(a, { optionIndex: 0, partnerGuess: bRight ? 1 : 0 });
    answer(b, { optionIndex: 1, partnerGuess: aRight ? 0 : 1 });
  };
  const state = () => engine.toPublicState(room);
  ok(state().coupleRound.number === 1 && state().coupleRound.total === 2 && !state().isDoublePoints, 'round 1 of 2, ordinary points');
  both(false, true);
  next();
  ok(room.phase === 'QUESTION_ACTIVE' && state().coupleRound.question === 2, 'inside a round the next question follows at once');
  both(false, true);
  next();
  ok(room.phase === 'SCOREBOARD' && state().roundWinners.join() === 'Amina' && room.players.get(a.id).score === 200, 'the scores come after the round: it goes to Amina');
  next();
  ok(state().isDoublePoints && state().coupleRound.next === null, 'every question of the last round is worth double');
  both(true, false);
  next();
  ok(state().isDoublePoints && room.players.get(b.id).score === 400, 'Brian can still turn it around');
  both(true, true);
  next();
  ok(room.phase === 'GAME_OVER', 'after the last round the game ends');
  ok([a, b].map((p) => room.players.get(p.id).stats.roundsWon).join() === '1,1' && room.players.get(b.id).score === 800, 'one round each, and Brian wins on points');
  ok(!computeAwards([...room.players.values()]).awards.some((w) => w.key === 'rounds'), 'no award for most rounds when it is level');
  const awards = computeAwards([...room.players.values()].map((p: any) => ({ ...p }))).awards;
  ok(awards[0].title === 'Knows Brian' && awards[0].name === 'Amina' && awards[0].detail === '3 of 4 answers guessed', 'the final screen says who knows whom');
}

console.log(`\n${passed} passed`);
process.exit(0);
