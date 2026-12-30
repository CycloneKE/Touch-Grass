/**
 * Wrong answers and the bluff rounds.
 *   npm test
 *
 * Wrong answers must be close to the right one, and a bluff vote must always have enough choices.
 */
import { COUNTY_NEIGHBOURS, WRONG_ANSWERS } from '../src/shared/countyChoices.ts';
import { COUNTY_FACTS, buildCountyClashPrompts } from '../src/shared/countyFacts.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { CURATED_DECK, suitablePrompts } from '../src/shared/decks.ts';
import { BLUFF_FACTS_DECK } from '../src/shared/bluffFactsDeck.ts';
import { sameAnswer } from '../src/shared/answerMatch.ts';
import { isBluffFormat } from '../src/shared/types.ts';
import { SLANG_DECK } from '../src/shared/slangDeck.ts';
import { GameEngine } from '../src/server/gameEngine.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, name: string) {
  if (cond) passed++;
  else failed++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
}

console.log('\n1. County questions offer the counties next door');
const counties = new Set(COUNTY_FACTS.map((f) => f.county));
ok(counties.size === 47 && [...counties].every((c) => COUNTY_NEIGHBOURS[c]?.length >= 3), 'all 47 counties have neighbours listed');
const strangers = Object.entries(COUNTY_NEIGHBOURS).flatMap(([c, ns]) => ns.filter((n) => !counties.has(n) || n === c));
ok(strangers.length === 0, `every neighbour is another real county ${strangers.join(', ')}`.trim());
const factIds = new Set(COUNTY_FACTS.map((f) => f.id));
ok(Object.keys(WRONG_ANSWERS).every((id) => factIds.has(id)), 'every hand-picked list belongs to a question');
const unlisted = COUNTY_FACTS.filter((f) => f.answer !== f.county && !WRONG_ANSWERS[f.id]).map((f) => f.id);
ok(unlisted.length === 0, `questions about towns, parks and dishes have hand-picked wrong answers ${unlisted.join(', ')}`.trim());
const badCounty = buildCountyClashPrompts(COUNTY_FACTS).filter((q) => new Set(q.options).size !== 4).map((q) => q.id);
ok(badCounty.length === 0, `every county question has four different choices ${badCounty.join(', ')}`.trim());

console.log('\n2. The right slang meaning does not stand out');
for (const q of CURATED_DECK.filter((x) => x.format === 'sheng_bluff')) {
  const [right, ...wrong] = q.options!;
  const long = Math.max(...wrong.map((o) => o.length));
  if (new Set(q.options).size !== 4 || new Set(q.swahiliOptions).size !== 4 || right.length > long + 12 || Math.max(right.length, long) > 48) {
    ok(false, `${q.id} choices repeat, stand out or run long`);
  }
}
ok(true, 'slang choices checked');

console.log('\n3. New packs');
for (const [id, min] of [['music_history', 25], ['roots', 40], ['made_in_africa', 36], ['big_brain', 20], ['bluff_night', 40], ['football', 40], ['movies', 40], ['pop_culture', 36], ['online_life', 36]] as const) {
  ok(getPackPrompts(id).length >= min, `${id} has at least ${min} questions`);
}

{
  const engine: any = new GameEngine();
  const deal = (packId: string) => {
    const code = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 7, packId }).code;
    const room = engine.rooms.get(code);
    engine.startNewGame(room);
    engine.clearRoomTimer(room);
    return room.deck.map((q: any) => q.format as string);
  };
  ok(deal('music_history').every((f: string) => f === 'music_history'), 'the music history pack deals only music history');
  ok(deal('big_brain').every((f: string) => f === 'think_twice'), 'the puzzle pack deals only puzzles');
}

console.log('\n4. A bluff round with three players');
{
  const engine: any = new GameEngine();
  const prompt = BLUFF_FACTS_DECK[0];
  const code = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 7 }).code;
  const room = engine.rooms.get(code);
  const sent = new Map<string, any[]>();
  const sockets = ['Amina', 'Otieno', 'Njeri'].map((name) => {
    const log: any[] = [];
    sent.set(name, log);
    const ws: any = { readyState: 1, send: (raw: string) => log.push(JSON.parse(raw)), on() {}, close() {}, ping() {} };
    engine.handleSocketMessage(ws, JSON.stringify({ type: 'player:join', roomCode: code, name }));
    return ws;
  });
  const players: any[] = [...room.players.values()];
  ok(players.length === 3, 'three players joined');
  room.deck[0] = prompt;
  room.roundIndex = 0;
  room.phase = 'BLUFF_WRITE';
  const bluff = (i: number, text: string) =>
    engine.handleSocketMessage(sockets[i], JSON.stringify({ type: 'player:submit_bluff', roomCode: code, playerId: players[i].id, reconnectToken: players[i].reconnectToken, text }));
  bluff(0, '  tinder! ');
  ok(!room.bluffTexts.has(players[0].id), 'typing the real answer is refused');
  room.deck[0] = SLANG_DECK.find((q) => q.answer === 'To get rich')!;
  bluff(0, 'To become rich');
  bluff(0, 'kuwa tajiri');
  ok(!room.bluffTexts.has(players[0].id), 'the real answer in other words, or in Kiswahili, is refused');
  room.deck[0] = prompt;
  bluff(0, 'Jiji');
  bluff(1, 'jiji');
  ok(room.bluffTexts.size === 1, 'copying another player is refused');
  engine.buildBluffChoicesAndStartVote(room);
  const texts = room.bluffOptionsInternal.map((c: any) => c.text);
  ok(texts.length >= 4 && new Set(texts).size === texts.length, `one fake answer is topped up to ${texts.length} choices`);
  ok(room.bluffOptionsInternal.filter((c: any) => c.isReal).length === 1 && texts.includes('Jiji'), 'the real answer and the fake are both there');
  if (room.timerHandle) clearTimeout(room.timerHandle);
}

console.log('\n5. A fake answer may not be the real one in other words');
{
  // Over a thousand small checks: only the ones that fail are listed.
  const wrong: string[] = [];
  const check = (cond: boolean, name: string) => {
    if (!cond) wrong.push(name);
  };
  const SAME: [string, string][] = [
    ['To get rich', 'To become rich'],
    ['To get rich', 'becoming wealthy'],
    ['To get rich', 'getting really rich!'],
    ['To get rich', 'to make money'],
    ['To get rich', 'to get rich quickly'],
    ['Oryx', 'an oryx'],
    ['KES 500', '500 bob'],
    ['KES 500', 'five hundred shillings'],
    ['KES 1,000', '1000/='],
    ['Shilingi hamsini', '50 bob'],
    ['Shilingi mia moja', 'KES 100'],
    ['40 bob', 'forty shillings'],
    ['To run', 'running away'],
    ['To lose your nerve', 'to get scared'],
    ['Hard work and hustle', 'hard work'],
    ['A solid, dependable guy', 'a dependable person'],
    ['A close friend', 'best friend'],
    ['Police officer', 'a cop'],
    ['An old car', 'old vehicle'],
    ['Upcountry', 'up country'],
    ['Exam cheat notes', 'cheat notes'],
    ['Nonsense', 'nonsence'],
    ['Climbed Mount Kenya', 'they climbed mt kenya'],
    ['Kutajirika', 'kuwa tajiri'],
    ['You have failed', 'you failed'],
  ];
  for (const [a, b] of SAME) check(sameAnswer(a, b) && sameAnswer(b, a), `"${b}" should count as "${a}"`);

  const DIFFERENT: [string, string][] = [
    ['To get rich', 'To get married'],
    ['To get rich', 'To get lost'],
    ['KES 500', 'KES 200'],
    ['KES 500', 'KES 5,000'],
    ['One shilling', 'A pound'],
    ['Twenty shillings', 'Two hundred shillings'],
    ['An old car', 'An old man'],
    ['An old car', 'A car wash'],
    ['House', 'A house party'],
    ['To run', 'To run a business'],
    ['A lie', 'To lie down on a sofa'],
    ['A close friend', 'A friend request'],
    ['Hard work and hustle', 'Hard luck'],
    ['Money', 'Monkey'],
    ['Oxygen', 'Money'],
    ['To eat', '???'],
  ];
  for (const [a, b] of DIFFERENT) check(!sameAnswer(a, b) && !sameAnswer(b, a), `"${b}" should be allowed when the answer is "${a}"`);

  const cards = suitablePrompts({
    mode: 'big_room',
    occasion: 'squad',
    energy: 'lit',
    totalRounds: 7,
    spiceEnabled: false,
    formats: ['sheng_bluff', 'bluff_facts'],
  }).filter((q) => isBluffFormat(q.format));
  check(cards.length >= 80, `found the bluff questions (${cards.length})`);
  for (const q of cards) {
    for (const list of [q.options ?? [], q.swahiliOptions ?? []]) {
      list.forEach((a, i) =>
        list.slice(i + 1).forEach((b) => check(!sameAnswer(a, b), `${q.id}: the choices "${a}" and "${b}" are different answers`))
      );
    }
  }
  ok(wrong.length === 0, `${SAME.length} rewordings are refused, ${DIFFERENT.length} real fakes and every written choice are allowed ${wrong.join('; ')}`.trim());
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
