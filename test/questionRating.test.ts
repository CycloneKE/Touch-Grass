/**
 * How the game learns: question ratings, fitting the room, fair dealing and what is saved.
 *   npm test
 */
import assert from 'node:assert/strict';
import { GameEngine } from '../src/server/gameEngine.ts';
import { QuestionRatings } from '../src/server/questionRatings.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { buildCuratedDeck, RECENT_PROMPT_MEMORY, suitablePrompts } from '../src/shared/decks.ts';
import { EVENT_TEMPLATES } from '../src/shared/events.ts';
import {
  addResult,
  ANSWERS_TO_TRUST,
  canBeRated,
  expectedShare,
  fitNextQuestion,
  flagQuestion,
  isAllowed,
  learnedTier,
  nextRoomLevel,
  readTotals,
  toughnessOf,
  type QuestionTotals,
  type RoundResult,
} from '../src/shared/questionRating.ts';
import type { PromptItem } from '../src/shared/types.ts';

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; console.log('  ok:', msg); };

const all = getPackPrompts('all_star');
const pick = (tier: PromptItem['tier'], format: PromptItem['format'] = 'county_clash') =>
  all.find((q) => q.format === format && q.tier === tier && canBeRated(q))!;
const result = (prompt: PromptItem, right: number, answers: number, guess = 0.25): RoundResult => ({ prompt, right, answers, passes: 0, guess });
const after = (prompt: PromptItem, right: number, answers: number, games: number, level = 0) => {
  let t: QuestionTotals | undefined;
  for (let i = 0; i < games; i++) t = addResult(t, result(prompt, right, answers), level);
  return t!;
};

console.log('\n# Questions learn');
{
  const easy = pick('rahisi');
  ok(after(easy, 0, 5, 1).toughness > toughnessOf(easy), 'a question everybody misses gets tougher');
  ok(after(easy, 5, 5, 1).toughness < toughnessOf(easy), 'a question everybody knows gets easier');
  ok(after(easy, 0, 500, 1).toughness - toughnessOf(easy) < 2.5, 'one huge room cannot run away with a rating');
  ok(learnedTier(easy, after(easy, 0, 5, 2)) === 'rahisi', `the writer's mark stands until ${ANSWERS_TO_TRUST} answers`);
  ok(learnedTier(easy, after(easy, 1, 5, 12)) === 'ngumu', 'then an "easy" question that rooms keep missing counts as hard');
  ok(after(easy, 2, 5, 10, 1.5).toughness > after(easy, 2, 5, 10, -1.5).toughness, 'missing it says more when the room is strong');
  ok(JSON.stringify(Object.keys(after(easy, 1, 5, 3)).sort()) ===
    JSON.stringify(['answers', 'games', 'id', 'passes', 'right', 'strongAnswers', 'strongRight', 'toughness']),
  'only totals are kept');
  ok(readTotals({ id: 'x', toughness: NaN }) === null && readTotals(null) === null && readTotals({ id: 'x', toughness: 9, answers: 2, right: 7 })?.right === 2, 'damaged totals are refused or repaired');
}

console.log('\n# Rooms learn');
{
  const q = pick('kati');
  ok(nextRoomLevel(0, 0, result(q, 5, 5), 0) > 0 && nextRoomLevel(0, 0, result(q, 0, 5), 0) < 0, 'the level follows the answers');
  ok(nextRoomLevel(0.3, 2, result(q, 0, 0), 0) === 0.3, 'a round nobody answered says nothing');
  ok(Math.abs(nextRoomLevel(0, 0, result(q, 0, 5), 0)) > Math.abs(nextRoomLevel(0, 6, result(q, 0, 5), 0)), 'early rounds move it most');
  ok(expectedShare(-9, 0, 0.25) > 0.24, 'lucky guesses are allowed for');
}

console.log('\n# Fitting the room');
{
  const base = { pool: all, avoid: new Set<string>(), target: 0.65, difficulty: 'mixed' as const, totalsOf: () => undefined };
  const hard = pick('ngumu'), easy = pick('rahisi');
  const fits = (planned: PromptItem, level: number, extra = {}) =>
    Array.from({ length: 60 }, () => fitNextQuestion({ ...base, planned, level, ...extra }));
  const forWeak = fits(hard, -1.2), forStrong = fits(easy, 1.8);
  ok(forWeak.every((q) => q.tier === 'rahisi' && q.format === hard.format), 'a struggling room gets an easier question in the same category');
  ok(forStrong.every((q) => q.tier === 'ngumu'), 'a strong room gets a harder one');
  ok(new Set(forWeak.map((q) => q.id)).size > 5, 'it is picked from many, not always the same one');
  ok(fits(hard, -1.2, { difficulty: 'hard' }).every((q) => q.tier !== 'rahisi'), 'Hard never drops to an easy question');
  ok(fits(pick('kati'), 2.5, { difficulty: 'easy' }).every((q) => q.tier !== 'ngumu'), 'Easy never climbs to a hard one');
  const moving = all.find((q) => q.mood && q.mood !== 'surprising' && q.tier === 'ngumu' && canBeRated(q))!;
  ok(fits(moving, -1.2).every((q) => (q.mood === 'funny') === (moving.mood === 'funny') && q.mood), 'a funny or moving question is replaced by one like it');
  const avoid = new Set(forWeak.map((q) => q.id));
  ok(fits(hard, -1.2, { avoid }).every((q) => !avoid.has(q.id)), 'a question shown lately is not brought in');
  const ice = all.find((q) => q.format === 'icebreaker')!;
  ok(fitNextQuestion({ ...base, planned: ice, level: -2 }) === ice, 'icebreakers are left alone');
}

console.log('\n# Suspect questions');
{
  const q = pick('kati');
  ok(flagQuestion(q, after(q, 0, 4, 6)) === 'check_answer', 'fewer right than guessing: check the answer');
  ok(flagQuestion(q, after(q, 0, 4, 3)) === null, 'not on a handful of answers');
  ok(flagQuestion(q, after(q, 3, 5, 10)) === null, 'a well-behaved question is left alone');
  ok(flagQuestion(q, { ...after(q, 0, 4, 6), checked: true }) !== 'check_answer', 'once checked, it is not listed again');
}

console.log('\n# Saving');
{
  const q = pick('kati');
  let stored: unknown[] | null = null;
  const saves: QuestionTotals[][] = [];
  let canSave = true;
  const db = {
    loadQuestionTotals: async () => stored,
    saveQuestionTotals: async (rows: QuestionTotals[]) => { if (canSave) saves.push(rows); return canSave; },
  };
  const ratings = new QuestionRatings(db);
  ratings.record(result(q, 1, 4), 0);
  await ratings.sync();
  ok(saves.length === 0, 'nothing is written while the saved totals cannot be read');
  stored = [after(q, 3, 5, 10), { junk: true }];
  canSave = false;
  await ratings.sync();
  ok(ratings.get(q.id)!.answers === 54 && saves.length === 0, 'saved and new answers are added together');
  canSave = true;
  await ratings.sync();
  await ratings.sync();
  ok(saves.length === 1 && saves[0].length === 1 && saves[0][0].answers === 54, 'a failed save is tried again, and only once');
  ratings.reset(q);
  ok(ratings.get(q.id)!.answers === 0 && ratings.get(q.id)!.toughness === 0, 'a corrected question starts again');
}

console.log('\n# Fair dealing');
for (const t of EVENT_TEMPLATES) {
  const params = { ...t, spiceEnabled: false };
  const suits = suitablePrompts(params).filter((q) => isAllowed(q, t.difficulty, q.tier));
  let recent: string[] = [];
  const seen = new Set<string>();
  const last = new Map<string, number>();
  const dealt: Record<string, number> = {};
  let soonest = Infinity;
  const games = 250;
  for (let g = 0; g < games; g++) {
    for (const q of buildCuratedDeck({ ...params, recentIds: recent }).flatMap((d) => (d.twin ? [d, d.twin] : [d]))) {
      if (last.has(q.id)) soonest = Math.min(soonest, g - last.get(q.id)!);
      last.set(q.id, g);
      seen.add(q.id);
      dealt[q.format] = (dealt[q.format] ?? 0) + 1;
      recent = [...recent.filter((id) => id !== q.id), q.id].slice(-RECENT_PROMPT_MEMORY);
    }
  }
  // A big category cannot show more questions than it had turns, and draws at random.
  const possible = t.formats.reduce((n, f) => n + Math.min(dealt[f] ?? 0, suits.filter((q) => q.format === f).length), 0);
  ok(seen.size >= possible * 0.75, `${t.name}: ${seen.size} different questions in ${games} games, of ${possible} possible`);
  // A marathon uses four times as many questions a game, so its games are counted as fewer.
  ok(soonest >= (t.totalRounds >= 50 ? 5 : 10), `${t.name}: no question comes back within ${soonest} games on one screen`);
}

console.log('\n# In a room');
{
  const engine: any = new GameEngine();
  const socket = () => ({ OPEN: 1, readyState: 1, sent: [] as any[], send(raw: string) { this.sent.push(JSON.parse(raw)); } }) as any;
  const say = (ws: any, msg: object) => engine.handleSocketMessage(ws, JSON.stringify(msg));
  /** Plays a whole game in which every player is right, or every player is wrong. */
  const play = (right: boolean, extra: object = {}) => {
    const { code, hostSecret } = engine.createRoom({ mode: 'big_room', formats: ['county_clash', 'roots', 'kcpe_revenge'], totalRounds: 12, ...extra });
    const host = socket();
    say(host, { type: 'host:attach', roomCode: code, hostSecret });
    const phones = ['Amina', 'Otieno', 'Wanjiru'].map((name) => {
      const ws = socket();
      say(ws, { type: 'player:join', roomCode: code, name, avatarId: 'simba' });
      return { ws, ...ws.sent.find((m: any) => m.playerId) };
    });
    say(host, { type: 'host:start_game', roomCode: code, hostSecret, recentIds: ['seen-before', 7, 'x'.repeat(900)] });
    const room = engine.rooms.get(code);
    const played: PromptItem[] = [];
    while (room.phase !== 'GAME_OVER') {
      if (room.phase === 'QUESTION_ACTIVE') {
        played.push(room.deck[room.roundIndex]);
        for (const p of phones) {
          say(p.ws, {
            type: 'player:submit_answer', roomCode: code, playerId: p.playerId, reconnectToken: p.reconnectToken,
            optionIndex: right ? room.shuffledCorrectIndex : (room.shuffledCorrectIndex + 1) % 4,
          });
        }
        assert.equal(room.phase, 'ROUND_REVEAL');
      } else say(host, { type: 'host:next_step', roomCode: code, hostSecret });
    }
    return { room, played, host };
  };
  const hardness = (qs: PromptItem[]) => qs.slice(4).reduce((n, q) => n + toughnessOf(q), 0) / (qs.length - 4);
  const strong = Array.from({ length: 8 }, () => play(true));
  const weak = Array.from({ length: 8 }, () => play(false));
  const s = strong.reduce((n, g) => n + hardness(g.played), 0) / 8, w = weak.reduce((n, g) => n + hardness(g.played), 0) / 8;
  ok(s > w + 0.5, `strong rooms end on harder questions than weak ones (${s.toFixed(2)} against ${w.toFixed(2)})`);
  ok([...strong, ...weak].every((g) => new Set(g.played.map((q) => q.id)).size === 12), 'a swap never repeats a question');
  ok(!strong[0].room.recentIds.some((id: string) => id.length > 80) && strong[0].room.recentIds.includes('seen-before') && strong[0].room.recentIds.length === 13,
    'the room avoids what the screen has shown, and ignores nonsense');
  ok(strong[0].room.level === 0 && strong[0].room.results.length === 0, 'the room is forgotten when the game ends');
  const learned = strong[0].played.map((q) => engine.ratings.get(q.id));
  ok(learned.every((t: any) => t.answers >= 3) && engine.getRatingsReport().answers === 16 * 12 * 3, 'every answer is counted once');
  ok(!JSON.stringify([...engine.ratings.totals.values()]).match(/Amina|Otieno|Wanjiru/), 'no player is in the totals');
  ok(!JSON.stringify(strong[0].host.sent).includes('toughness'), 'ratings are not sent to screens');

  const own = play(true, { formats: ['roots'], totalRounds: 5, own: { name: 'Us', questions: [{ prompt: 'Who cooks best?', answer: 'Baba', wrong: ['Mama', 'Juma', 'Me'] }] } });
  ok(own.played.some((q) => q.ownCategory) && own.played.filter((q) => q.ownCategory).every((q) => !engine.ratings.get(q.id)), "the host's own question is played but never rated");
}

console.log(`\n${passed} passed`);
process.exit(0);
