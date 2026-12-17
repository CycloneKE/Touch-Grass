/**
 * Una Uhakika? (the twist round): content integrity, scoring rules, deck
 * selection, and a full closest-guess round played through the real engine.
 *   npm test
 */
import { GameEngine } from '../src/server/gameEngine.ts';
import { buildCuratedDeck } from '../src/shared/decks.ts';
import { MYTH_FACT_OPTIONS, TWIST_DECK } from '../src/shared/twistDeck.ts';
import { BULLSEYE_BONUS, parseGuess, scoreClosestGuesses } from '../src/shared/twistScoring.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }

function fakeSocket() {
  const sock: any = {
    OPEN: 1,
    readyState: 1,
    sent: [] as any[],
    send(raw: string) { this.sent.push(JSON.parse(raw)); },
  };
  return sock;
}

section('1. content: every twist question is well formed');
{
  const ids = new Set(TWIST_DECK.map((q) => q.id));
  ok(ids.size === TWIST_DECK.length, 'ids are unique');
  ok(TWIST_DECK.every((q) => q.format === 'una_uhakika'), 'every item uses the una_uhakika format');
  ok(TWIST_DECK.every((q) => q.reviewed === false && !!q.reviewerNote), 'every item is flagged for review with a note of what to verify');
  ok(TWIST_DECK.every((q) => q.culturalNote.startsWith('Ulijua?')), 'every reveal starts with the "Ulijua?" learning hook');

  const everyString = TWIST_DECK.flatMap((q) => [q.prompt, q.englishPrompt ?? '', q.answer, q.culturalNote, ...(q.options ?? [])]);
  ok(everyString.every((t) => !t.includes('—')), 'no em dashes anywhere in question text');

  const traps = TWIST_DECK.filter((q) => q.twistKind === 'trap');
  const myths = TWIST_DECK.filter((q) => q.twistKind === 'myth_fact');
  const guesses = TWIST_DECK.filter((q) => q.twistKind === 'closest_guess');
  ok(traps.length >= 16 && myths.length >= 17 && guesses.length >= 13, `healthy mix: ${traps.length} traps, ${myths.length} myth/fact, ${guesses.length} closest guess`);
  ok(traps.length + myths.length + guesses.length === TWIST_DECK.length, 'every item has a known twist kind');

  ok(traps.every((q) => q.options?.length === 4 && q.options[q.correctIndex!] === q.answer && new Set(q.options).size === 4),
    'traps: four distinct options and the answer is the correct option');
  ok(myths.every((q) => q.options?.[0] === MYTH_FACT_OPTIONS[0] && q.options?.[1] === MYTH_FACT_OPTIONS[1] && q.options[q.correctIndex!] === q.answer),
    'myth/fact: options are exactly Kweli then Uongo and the answer matches');
  ok(myths.some((q) => q.correctIndex === 0) && myths.some((q) => q.correctIndex === 1), 'myth/fact has both facts and myths so "always Kweli" does not work');
  ok(guesses.every((q) => Number.isFinite(q.numericAnswer) && !!q.unit), 'closest guess: numeric answer and unit are set');
  ok(guesses.filter((q) => q.unit === 'year').length >= 5 && guesses.filter((q) => q.unit === 'year').every((q) => q.scoreScale === 30),
    'every year question measures "close" in years (scale 30), not in percent of the year');
  ok(guesses.filter((q) => q.unit !== 'year').every((q) => q.scoreScale === undefined),
    'non-year questions keep the default percent-based scoring');
  ok(guesses.every((q) => q.options?.length === 4 && q.correctIndex === 0 && q.options[0] === q.answer),
    'closest guess: Lite-mode fallback options include the answer first');
  ok(traps.every((q) => !!q.englishPrompt) && guesses.every((q) => !!q.englishPrompt) && myths.every((q) => !!q.englishPrompt),
    'every question has an English prompt for the English language mix');
}

section('2. parsing typed guesses');
{
  ok(parseGuess('5,199') === 5199, 'thousands commas are accepted');
  ok(parseGuess(' 47.6 ') === 47.6, 'decimals and surrounding spaces are accepted');
  ok(parseGuess('1 250') === 1250, 'spaces as thousands separators are accepted');
  ok(parseGuess(1899) === 1899, 'plain numbers pass through');
  ok(parseGuess('') === null && parseGuess('abc') === null && parseGuess('12abc') === null, 'text is rejected');
  ok(parseGuess('1e9') === null, 'scientific notation is rejected');
  ok(parseGuess(NaN) === null && parseGuess(Infinity) === null, 'NaN and Infinity are rejected');
  ok(parseGuess(undefined) === null && parseGuess(null) === null, 'missing values are rejected');
  ok(parseGuess('999999999999999') === null, 'absurdly large values are rejected');
}

section('3. closest-guess scoring rules');
{
  const t = 1000;
  const run = (guesses: number[]) =>
    scoreClosestGuesses(guesses.map((g, i) => ({ playerId: `p${i}`, guess: g, submittedAt: i })), t, 200);

  let r = run([1000, 900, 400]);
  ok(r[0].points === 200 + BULLSEYE_BONUS && r[0].counted, 'exact answer wins the base points plus the bullseye bonus');
  ok(r[1].points === 100 && r[1].counted, 'within 10% (but not the winner) earns half');
  ok(r[2].points === 0 && !r[2].counted, 'a wild guess earns nothing');

  r = run([950, 1300, 1100, 1200]);
  ok(r[0].points === 200 && !r[0].reason.includes('Bullseye'), 'nearest guess (no bullseye) earns exactly the base points');
  ok(r[2].points === 100, 'a guess exactly 10% away still earns half');
  ok(r[3].points === 50 && !r[3].counted, 'a guess 20% away earns a quarter but does not build a streak');
  ok(r[1].points === 0, 'a guess 30% away earns nothing');

  r = run([900, 1100]);
  ok(r[0].points === 200 && r[1].points === 200, 'a tie for nearest gives both players the full points');

  // Year questions: 10% of 1899 is 190 years, so they score against a scale of 30 instead.
  const years = (guesses: number[], scale?: number) =>
    scoreClosestGuesses(guesses.map((g, i) => ({ playerId: `y${i}`, guess: g, submittedAt: i })), 1899, 300, scale);
  r = years([1899, 1897, 1892, 1950], 30);
  ok(r[0].points === 300 + BULLSEYE_BONUS, 'year: the exact year is a bullseye');
  ok(r[1].points === 150, 'year: 2 years out earns half');
  ok(r[2].points === 75, 'year: 7 years out earns a quarter');
  ok(r[3].points === 0, 'year: 51 years out earns nothing');
  r = years([1899, 1950]);
  ok(r[1].points === 150, 'without a scale a 51 year miss on 1899 would wrongly earn half (this is why years need one)');

  r = scoreClosestGuesses([{ playerId: 'a', guess: 1899, submittedAt: 1 }], 1899, 300);
  ok(r[0].points === 300 + BULLSEYE_BONUS, 'a lone bullseye scores');
  ok(scoreClosestGuesses([], 10, 100).length === 0, 'no guesses means no results');
  r = scoreClosestGuesses([{ playerId: 'a', guess: 5, submittedAt: 1 }, { playerId: 'b', guess: 0.4, submittedAt: 2 }], 0, 100);
  ok(r[1].points === 100 && r[0].points === 0, 'a target of zero does not divide by zero');
}

section('4. deck builder: the twist round actually shows up in games');
{
  const modes = ['couples', 'squad', 'big_room'] as const;
  for (const mode of modes) {
    let games = 0;
    let withTwist = 0;
    for (let i = 0; i < 150; i++) {
      const deck = buildCuratedDeck({
        mode, occasion: 'squad', energy: 'lit', totalRounds: 7, spiceEnabled: false,
      });
      games++;
      if (deck.some((q) => q.format === 'una_uhakika')) withTwist++;
    }
    ok(withTwist > 0, `${mode}: the twist round appears in generated decks (${withTwist}/${games} games)`);
  }

  const kinds = new Set<string>();
  for (let i = 0; i < 400; i++) {
    const deck = buildCuratedDeck({ mode: 'squad', occasion: 'squad', energy: 'lit', totalRounds: 9, spiceEnabled: false });
    for (const q of deck) if (q.twistKind) kinds.add(q.twistKind);
  }
  ok(kinds.size === 3, `all three twist kinds get dealt over many games (${[...kinds].join(', ')})`);
}

(async () => {
  const engine: any = new GameEngine();
  const sendMsg = (ws: any, code: string, msg: Record<string, unknown>) =>
    engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, ...msg }));
  const join = (code: string, name: string) => {
    const ws = fakeSocket();
    sendMsg(ws, code, { type: 'player:join', name });
    return { ws, assigned: ws.sent.find((m: any) => m.type === 'player:assigned') };
  };
  const stateFor = (p: any) => [...p.ws.sent].reverse().find((m: any) => m.type === 'room:state')?.state;

  section('5. a closest-guess round, played through the real engine');
  {
    const r = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5 });
    const code: string = r.code;
    const a = join(code, 'Amina');
    const b = join(code, 'Brian');
    const c = join(code, 'Chebet');
    sendMsg(fakeSocket(), code, { type: 'host:start_game', hostSecret: r.hostSecret });

    const room = engine.rooms.get(code);
    const guessItem = TWIST_DECK.find((q) => q.id === 'tw-guess-1')!; // 5,199 metres, tier kati = 200
    const filler = TWIST_DECK.find((q) => q.id === 'tw-trap-4')!;
    room.deck = [guessItem, filler];
    room.roundIndex = 0;
    engine.startRound(room);

    ok(room.phase === 'QUESTION_ACTIVE', 'round opens straight into the question');
    const view = stateFor(a);
    ok(view.currentPrompt.twistKind === 'closest_guess', 'phones are told this is a closest-guess question');
    ok(view.currentPrompt.unit === 'metres', 'phones are told the unit to show beside the number box');
    ok(!view.currentPrompt.options || view.currentPrompt.options.length === 0, 'no answer buttons are sent for a typed-number question');
    ok(!JSON.stringify(view).includes('numericAnswer'), 'the true number is never sent to phones during the question');

    sendMsg(a.ws, code, { type: 'player:submit_answer', playerId: a.assigned.playerId, reconnectToken: a.assigned.reconnectToken, numericGuess: 'banana' });
    ok(a.ws.sent.some((m: any) => m.type === 'error'), 'a non-number guess is refused with an error');
    ok(!room.submissions.has(a.assigned.playerId), 'a refused guess does not lock the player out of trying again');

    sendMsg(a.ws, code, { type: 'player:submit_answer', playerId: a.assigned.playerId, reconnectToken: a.assigned.reconnectToken, numericGuess: '5,199' });
    sendMsg(b.ws, code, { type: 'player:submit_answer', playerId: b.assigned.playerId, reconnectToken: b.assigned.reconnectToken, numericGuess: 5000 });
    ok(room.phase === 'QUESTION_ACTIVE', 'round waits while someone has not answered');
    sendMsg(c.ws, code, { type: 'player:submit_answer', playerId: c.assigned.playerId, reconnectToken: c.assigned.reconnectToken, numericGuess: '3000' });

    ok(room.phase === 'ROUND_REVEAL', 'round reveals once everyone has guessed');
    const players = room.players;
    const score = (p: any) => players.get(p.assigned.playerId).score;
    ok(score(a) === 200 + BULLSEYE_BONUS, 'Amina, exactly right, gets the base points plus the bullseye bonus');
    ok(score(b) === 100, 'Brian, within 10%, gets half the points');
    ok(score(c) === 0, 'Chebet, far off, gets nothing');
    ok(players.get(a.assigned.playerId).streak === 1 && players.get(c.assigned.playerId).streak === 0, 'streaks follow the scoring');
    const seenByA = stateFor(a).players;
    ok(seenByA.find((p: any) => p.id === a.assigned.playerId).lastPointsDelta === 200 + BULLSEYE_BONUS &&
       seenByA.find((p: any) => p.id === b.assigned.playerId).lastPointsDelta === 100,
      'phones are told how many points each player just earned (this drives the "+300 pts" card)');

    const reveal = stateFor(a).reveal;
    ok(reveal.correctAnswer === '5,199 metres', 'the reveal shows the true answer with its unit');
    ok(reveal.culturalNote.startsWith('Ulijua?'), 'the reveal carries the learning note');
    ok(reveal.voteTallies?.length === 3 && reveal.voteTallies[0].isWinner === true && reveal.voteTallies[0].voterNames[0] === 'Amina',
      'the reveal lists every guess, nearest first, with the winner marked');
    ok(reveal.winners[0].name === 'Amina' && /Bullseye/.test(reveal.winners[0].reason), 'the winners list explains why');
  }

  section('6. myth or fact keeps Kweli above Uongo, and a trap still scores normally');
  {
    const r = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5 });
    const code: string = r.code;
    const a = join(code, 'Amina');
    const b = join(code, 'Brian');
    sendMsg(fakeSocket(), code, { type: 'host:start_game', hostSecret: r.hostSecret });
    const room = engine.rooms.get(code);

    const mythItem = TWIST_DECK.find((q) => q.id === 'tw-myth-1')!; // myth, correct answer is Uongo (index 1)
    const trapItem = TWIST_DECK.find((q) => q.id === 'tw-trap-7')!;
    room.deck = [mythItem, trapItem, trapItem];
    room.roundIndex = 0;

    for (let i = 0; i < 25; i++) {
      engine.startRound(room);
      if (room.shuffledOptions[0] !== MYTH_FACT_OPTIONS[0] || room.shuffledCorrectIndex !== 1) {
        ok(false, 'myth/fact options were shuffled');
        break;
      }
      if (i === 24) ok(true, 'myth/fact options keep Kweli first and the right index across 25 deals');
    }

    engine.startRound(room);
    sendMsg(a.ws, code, { type: 'player:submit_answer', playerId: a.assigned.playerId, reconnectToken: a.assigned.reconnectToken, optionIndex: 1 });
    sendMsg(b.ws, code, { type: 'player:submit_answer', playerId: b.assigned.playerId, reconnectToken: b.assigned.reconnectToken, optionIndex: 0 });
    ok(room.players.get(a.assigned.playerId).score > 0, 'calling a myth a Myth scores');
    ok(room.players.get(b.assigned.playerId).score === 0, 'falling for the myth does not');
  }

  section('7. Kiswahili mode serves full Kiswahili prompts, options, and reveal');
  {
    const r = engine.createRoom({ mode: 'squad', occasion: 'pub', energy: 'lit', languageMix: 'swahili', totalRounds: 5 });
    const code: string = r.code;
    const a = join(code, 'Zainab');
    const b = join(code, 'Kamau');
    sendMsg(fakeSocket(), code, { type: 'host:start_game', hostSecret: r.hostSecret });
    const room = engine.rooms.get(code);
    const swItem = TWIST_DECK.find((q) => q.id === 'tw-trap-1')!;
    const swMyth = TWIST_DECK.find((q) => q.id === 'tw-myth-1')!;
    room.deck = [swItem, swMyth];
    room.roundIndex = 0;
    engine.startRound(room);

    const view = stateFor(a);
    ok(view.languageMix === 'swahili', 'room reports swahili language mode');
    ok(view.currentPrompt.prompt === swItem.swahiliPrompt, 'players receive Kiswahili question stem');
    const swOptsSet = new Set(swItem.swahiliOptions);
    ok(
      view.currentPrompt.options.length === 4 && view.currentPrompt.options.every((o: string) => swOptsSet.has(o)),
      'players receive Kiswahili answer choices'
    );

    const correctIdx = room.shuffledCorrectIndex;
    sendMsg(a.ws, code, { type: 'player:submit_answer', playerId: a.assigned.playerId, reconnectToken: a.assigned.reconnectToken, optionIndex: correctIdx });
    sendMsg(b.ws, code, { type: 'player:submit_answer', playerId: b.assigned.playerId, reconnectToken: b.assigned.reconnectToken, optionIndex: (correctIdx + 1) % 4 });

    const reveal = stateFor(a).reveal;
    ok(reveal.correctAnswer === swItem.swahiliAnswer, 'reveal shows Kiswahili answer');
    ok(reveal.culturalNote === swItem.swahiliCulturalNote, 'reveal shows Kiswahili cultural note');
  }

  console.log(`\nTWIST ROUND: ${passed} passed, ${failed} failed`);
  if (failed) process.exit(1);
  console.log('ALL GREEN');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });

