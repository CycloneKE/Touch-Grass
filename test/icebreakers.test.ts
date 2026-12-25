/**
 * Icebreaker rounds: how they are won, checked first as plain rules and then in a live room.
 *   npm test
 *
 * Reported by players: "you can vote for yourself, and it is not obvious how one wins or loses."
 */
import assert from 'node:assert/strict';
import { GameEngine } from '../src/server/gameEngine.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { buildCuratedDeck } from '../src/shared/decks.ts';
import { GROUP_ICEBREAKERS, HOME_ICEBREAKERS } from '../src/shared/hardDeck.ts';
import { canVoteForSelf, icebreakerKind, icebreakerRule, pickPerformer, scoreIcebreaker, type IcebreakerVote } from '../src/shared/icebreakerRules.ts';
import type { IcebreakerSubType } from '../src/shared/types.ts';

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; console.log('  ok:', msg); };

const score = (kind: IcebreakerSubType, votes: Record<string, string | number>, extra = {}) => {
  const r = scoreIcebreaker({
    kind,
    votes: Object.entries(votes).map(([id, v]): IcebreakerVote => ({
      voterId: id, voterName: id, ...(typeof v === 'number' ? { optionIndex: v } : { targetId: v }),
    })),
    options: ['Left', 'Right'], nameOf: (id) => id, tierPoints: 200, multiplier: 1, sw: false, ...extra,
  });
  return { ...r, paid: Object.fromEntries(r.awards.map((a) => [a.playerId, a.points])) };
};

console.log('\n# Most likely to');
assert.deepEqual(score('most_likely', { A: 'C', B: 'C', C: 'A' }).paid, { A: 150, B: 150 });
ok(true, 'people who named the top pick score; the person picked does not');
assert.deepEqual(score('most_likely', { A: 'B', B: 'C', C: 'A' }).paid, {});
ok(true, 'three different names: nobody scores');
assert.deepEqual(score('most_likely', { A: 'B', C: 'B', B: 'A', D: 'A' }).paid, { A: 150, B: 150, C: 150, D: 150 });
ok(true, 'a tie on two votes each counts for both names');
ok(!canVoteForSelf(3) && canVoteForSelf(2), 'no self votes from three players up');

console.log('\n# Would you rather and couple match');
assert.deepEqual(score('would_you_rather', { A: 0, B: 0, C: 1 }).paid, { A: 150, B: 150 });
assert.deepEqual(score('would_you_rather', { A: 0, B: 1 }).paid, { A: 50, B: 50 });
assert.deepEqual(score('would_you_rather', { A: 0 }).paid, {});
ok(true, 'bigger side scores, an even split pays 50, one lone answer pays nothing');
assert.deepEqual(score('couple_match', { A: 1, B: 1 }).paid, { A: 200, B: 200 });
assert.deepEqual(score('couple_match', { A: 1, B: 0 }).paid, { A: 50, B: 50 });
ok(true, 'couples: same answer pays in full, different answers pay 50');

console.log('\n# Dares');
const performer = { id: 'P', name: 'P' };
assert.deepEqual(score('dare_story', { A: 0, B: 1 }, { performer }).paid, { P: 150 });
assert.deepEqual(score('dare_story', { A: 0, B: 1, C: 1 }, { performer }).paid, {});
assert.deepEqual(score('dare_story', {}, { performer }).paid, {});
assert.deepEqual(score('dare_story', { A: 0 }, { performer, performerPassed: true }).paid, {});
ok(true, 'half the judges or more must say yes; passing or no judges pays nothing');
const trio = [{ id: 'A', score: 300 }, { id: 'B', score: 100 }, { id: 'C', score: 0 }];
ok(pickPerformer(trio, new Map())?.id === 'C', 'the player with the lowest score goes first');
ok(pickPerformer(trio, new Map([['C', 1]]))?.id === 'B', 'nobody goes twice before the others have gone');

for (const kind of ['most_likely', 'would_you_rather', 'couple_match', 'dare_story', 'know_me'] as const) {
  for (const sw of [false, true]) ok(/\+150/.test(icebreakerRule(kind, 150, sw)), `${kind} rule states the points (${sw ? 'sw' : 'en'})`);
}

console.log('\n# The icebreaker pack suits the group');
const packItems = getPackPrompts('icebreakers_squad');
const deal = (mode: 'couples' | 'squad') => Array.from({ length: 60 }, () => buildCuratedDeck({
  mode, occasion: mode === 'couples' ? 'couples' : 'squad', energy: 'lit', totalRounds: 10, spiceEnabled: false, packItems,
}));
ok(deal('squad').every((d) => d.length === 10 && d.every((q) => q.modes.includes('squad'))), 'squads never get a question about a partner');
ok(deal('couples').every((d) => d.length === 10 && d.every((q) => q.modes.includes('couples'))), 'couples never get a question written for a group, and still get a full game');

console.log('\n# In a live room');
const all = [...GROUP_ICEBREAKERS, ...HOME_ICEBREAKERS];
const sample = (kind: string) => all.find((q) => icebreakerKind(q) === kind)!;
const engine: any = new GameEngine();
const socket = (): any => ({ OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); } });

function play(kind: string) {
  const { code } = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5 });
  const phones = ['Asha', 'Baraka', 'Chebet'].map((name) => {
    const ws = socket();
    engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, type: 'player:join', name }));
    return { ws, id: ws.sent.find((m: any) => m.type === 'player:assigned').playerId as string };
  });
  const room = engine.rooms.get(code);
  room.deck = [sample(kind), sample(kind)];
  room.roundIndex = 0;
  engine.startRound(room);
  const answer = (i: number, msg: object) =>
    engine.handleSocketMessage(phones[i].ws, JSON.stringify({ roomCode: code, type: 'player:submit_answer', playerId: phones[i].id, ...msg }));
  return { room, phones, answer, end: () => engine.clearRoomTimer(room), scoreOf: (i: number) => room.players.get(phones[i].id).score };
}

{
  const g = play('most_likely');
  g.answer(0, { targetPlayerId: g.phones[0].id });
  ok(!g.room.submissions.has(g.phones[0].id) && g.phones[0].ws.sent.some((m: any) => m.type === 'error'), 'a vote for yourself is refused, and you can choose again');
  g.answer(0, { targetPlayerId: g.phones[2].id });
  g.answer(1, { targetPlayerId: g.phones[2].id });
  g.answer(2, { targetPlayerId: g.phones[0].id });
  ok(g.room.phase === 'ROUND_REVEAL' && g.room.reveal.correctAnswer === 'Most likely: Chebet', 'the reveal says who was picked');
  assert.deepEqual([0, 1, 2].map(g.scoreOf), [150, 150, 0]);
  ok(true, 'the two who matched score, the person picked does not');
  g.end();
}
{
  const g = play('dare_story');
  const p = g.phones.findIndex((x) => x.id === g.room.performerId);
  const judges = [0, 1, 2].filter((i) => i !== p);
  ok(p >= 0, 'a dare puts one named player on the spot');
  g.answer(p, { optionIndex: 0 });
  ok(!g.room.submissions.has(g.phones[p].id), 'the performer cannot judge themselves');
  judges.forEach((i) => g.answer(i, { optionIndex: 0 }));
  ok(g.room.phase === 'ROUND_REVEAL' && g.scoreOf(p) === 150 && judges.every((i) => g.scoreOf(i) === 0), 'the round ends when the judges are done, and only the performer scores');
  g.end();
}
{
  const g = play('dare_story');
  const p = g.phones.findIndex((x) => x.id === g.room.performerId);
  g.answer(p, { skipped: true });
  ok(g.room.phase === 'ROUND_REVEAL' && g.scoreOf(p) === 0, 'passing ends the round at once with no points lost');
  g.end();
}
console.log(`\n${passed} passed`);
process.exit(0);
