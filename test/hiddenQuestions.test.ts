/**
 * Players meet a question only in a game, and its answer only once it is revealed.
 * Nothing the app downloads or the server sends may give either away before that.
 *   npm test
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { matchCountyLandmark } from '../src/components/art/CountyClashArt.tsx';
import { answersFor, getQuizDay } from '../src/lib/dailyChallenge.ts';
import { dealOffline } from '../src/lib/questions.ts';
import { buildDailyChallenge, dailyTurn } from '../src/server/dailyQuiz.ts';
import { dealOnePhone, offlineSet, questionCounts } from '../src/server/onePhoneGames.ts';
import { GameEngine } from '../src/server/gameEngine.ts';
import { COUNTY_FACTS } from '../src/shared/countyFacts.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { MUSIC_CATALOG } from '../src/shared/musicCatalog.ts';
import { PRACTICE_QUESTIONS, REFERENCE_QUESTIONS } from '../src/shared/onePhone.ts';
import { countyInQuestion } from '../src/shared/promptText.ts';
import { seal, unseal } from '../src/shared/sealed.ts';

// 1. No file with questions in it becomes part of the app that phones download.
const QUESTION_FILES =
  /^src\/server\/|\/(decks|\w+Deck|extraDecks|curatedPacks|musicCatalog|countyFacts\w*|countyChoices|kiswahiliQuestions)\.ts$/;
const cameFrom = new Map<string, string>();
const toRead = ['src/main.tsx'];
for (let file = toRead.pop(); file; file = toRead.pop()) {
  const code = readFileSync(file, 'utf8');
  for (const [, clause = '', target] of code.matchAll(/(?:import|export)\s*([^'";]*?)(?:from\s*|\(\s*)?['"](\.[^'"]+)['"]/g)) {
    if (/^type\b/.test(clause.trim())) continue;
    const base = path.join(path.dirname(file), target);
    const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((f) => /\.tsx?$/.test(f) && existsSync(f));
    if (!found || cameFrom.has(found)) continue;
    cameFrom.set(found, file);
    toRead.push(found);
  }
}
assert.ok(cameFrom.has('src/views/DailyChallengeView.tsx') && cameFrom.size > 100, 'the walk reaches the whole app');
const leaks = [...cameFrom].filter(([file]) => QUESTION_FILES.test(file)).map(([file, by]) => `${file} (from ${by})`);
assert.deepEqual(leaks, [], 'these files would put questions into the app');

// 2. The daily quiz: one question at a time, and no answer before the choice.
const now = Date.parse('2026-12-30T12:00:00+03:00');
const day = '2026-12-30';
const quiz = buildDailyChallenge(day);
const right = quiz.map((q) => q.correctDisplayIndex);
for (let made = 0; made <= quiz.length; made++) {
  const turn = dailyTurn(day, right.slice(0, made), now)!;
  assert.equal(turn.total, quiz.length);
  assert.deepEqual(turn.answered.map((q) => q.reveal?.correct), right.slice(0, made));
  assert.equal(turn.next?.id, quiz[made]?.id);
  assert.ok(!turn.next || !('reveal' in JSON.parse(JSON.stringify(turn.next))), 'the next question comes without its answer');
  for (const later of quiz.slice(made + 1)) assert.ok(!JSON.stringify(turn).includes(later.id), 'later questions are not sent');
}
const finished = dailyTurn(day, right, now)!;
assert.deepEqual(answersFor(finished.answered, right).map((a) => a.isCorrect), quiz.map(() => true));
assert.equal(answersFor(dailyTurn(day, right.slice(0, 2), now)!.answered, right).length, 2, 'only revealed questions are marked');
assert.equal(dailyTurn('2026-12-31', [], now), null, 'tomorrow’s quiz is not open');
assert.equal(dailyTurn('2026-12-20', [], now), null, 'nor is an old one');
for (const bad of [[9], [-1], [0.5], ['0'], [0, 0, 0, 0, 0, 0, 0], 'x', undefined]) {
  assert.equal(dailyTurn(day, bad, now), null, `refuses ${JSON.stringify(bad)}`);
}
assert.ok(getQuizDay(new Date(now)) <= day);

// 3. A county is named during its question only when the question names it itself.
let named = 0;
for (const item of getPackPrompts('county_clash_47')) {
  const shown = countyInQuestion(item);
  if (!shown) continue;
  named++;
  const photo = matchCountyLandmark(shown, item.id)?.label ?? '';
  assert.ok(!photo || !photo.includes(item.answer.replace(/ \(.*\)$/, '')), `${item.id}: its photo is not the answer`);
  assert.ok(item.prompt.toLowerCase().includes(shown.replace(/ \(\d+\)$/, '').toLowerCase()) && item.answer !== shown, `${item.id} gives nothing away`);
}
assert.ok(named > 0);

// During a question, the state sent to phones and the TV holds nothing that tells the answer.
{
  const engine: any = new GameEngine();
  const socket = () => ({ OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); } });
  const { code, hostSecret } = engine.createRoom({ mode: 'squad', occasion: 'squad', energy: 'lit', languageMix: 'english', totalRounds: 5 });
  const phones = ['Amina', 'Brian', 'Chebet'].map((name) => {
    const ws = socket();
    engine.handleSocketMessage(ws, JSON.stringify({ roomCode: code, type: 'player:join', name }));
    return ws;
  });
  const tv = socket();
  engine.handleSocketMessage(tv, JSON.stringify({ roomCode: code, type: 'host:attach', hostSecret }));
  engine.handleSocketMessage(tv, JSON.stringify({ roomCode: code, type: 'host:start_game', hostSecret }));
  const room = engine.rooms.get(code);
  let rounds = 0;
  for (const item of getPackPrompts('all_star')) {
    room.deck = [item, item];
    room.roundIndex = 0;
    for (const ws of [...phones, tv]) ws.sent = [];
    engine.startRound(room);
    if (room.phase === 'ROUND_REVEAL') continue;
    for (const ws of [...phones, tv]) {
      for (const { state } of ws.sent.filter((m) => m.type === 'room:state')) {
        const sent = JSON.stringify(state);
        for (const key of ['correctIndex', 'culturalNote', 'numericAnswer', 'reviewerNote', '"answer":"', '"swahiliAnswer"']) {
          assert.ok(!sent.includes(key), `${item.id}: ${key} is sent during ${room.phase}`);
        }
        assert.ok(!item.countyName || countyInQuestion(item) || !sent.includes(item.countyName), `${item.id}: the county is sent too soon`);
        rounds++;
      }
    }
  }
  assert.ok(rounds > 4000, `every question was played (${rounds} states read)`);
}

// 4. One-device games get one game's questions, which cannot be read in passing.
const live = { songs: MUSIC_CATALOG, countyFacts: COUNTY_FACTS };
const party = { game: 'party', packId: 'all_star', mode: 'squad', occasion: 'squad', energy: 'lit', difficulty: 'mixed', totalRounds: 7 } as const;
const partyDeal = dealOnePhone(party, live)!;
assert.ok(partyDeal.length >= 7 && partyDeal.length < 60, `a party gets a game's worth, not ${partyDeal.length}`);
assert.equal(dealOnePhone({ game: 'reference' }, live)!.length, REFERENCE_QUESTIONS);
assert.equal(dealOnePhone({ game: 'practice' }, live)!.length, PRACTICE_QUESTIONS);
assert.equal(dealOnePhone({ game: 'cup', packId: 'all_star', count: 500 }, live)!.length, 7, 'nobody can ask for the lot');
assert.equal(dealOnePhone({ game: 'everything' }, live), null);
assert.equal(dealOnePhone(null, live), null);
assert.deepEqual(dealOnePhone({ ...party, extraPrompts: ['x', null, { id: 1 }], recentIds: 'x' }, live)!.length, partyDeal.length);

const sealed = seal(partyDeal);
assert.deepEqual(unseal(sealed), JSON.parse(JSON.stringify(partyDeal)));
for (const text of [sealed, atob(sealed)]) assert.ok(!text.includes(partyDeal[0].prompt.slice(0, 12)), 'the question is scrambled');
assert.throws(() => unseal('[]'));

// 5. The small set for playing without internet is enough for every one-device game.
const all = getPackPrompts('all_star');
const kept = offlineSet();
assert.ok(kept.length < all.length / 4, `the set is a small share (${kept.length} of ${all.length})`);
assert.equal(dealOffline(kept, { game: 'reference' }, []).length, REFERENCE_QUESTIONS);
assert.equal(dealOffline(kept, { game: 'practice' }, []).length, PRACTICE_QUESTIONS);
for (const mode of ['squad', 'couples'] as const) {
  for (const totalRounds of [3, 7, 12]) {
    const deck = dealOffline(kept, { ...party, mode, occasion: mode, totalRounds, spiceEnabled: false, musicTheme: 'kenya', musicEra: 'all' }, []);
    assert.ok(deck.length >= totalRounds, `${mode}, ${totalRounds} rounds: ${deck.length} questions offline`);
    assert.equal(new Set(deck.map((p) => p.id)).size, deck.length, 'no question twice');
  }
}
assert.equal(dealOffline(kept, { game: 'cup', packId: 'all_star', count: 3 }, []).length, 3);
assert.equal(Object.values(questionCounts()).reduce((n, c) => n + (c?.all ?? 0), 0), all.length);

console.log(`hiddenQuestions: all checks passed (${cameFrom.size} app files, ${kept.length} questions kept for offline play)`);
process.exit(0); // The game engine keeps timers running.
