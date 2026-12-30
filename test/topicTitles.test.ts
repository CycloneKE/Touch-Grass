/**
 * Titles by topic, such as "Football expert": what counts, when they are earned, what is kept.
 *   npm test
 */
import {
  markTitlesTold,
  recordTopicAnswer,
  roomTopicAnswer,
  TITLE_LEVELS,
  titleShareText,
  titleText,
  topicOf,
  topicProgress,
  untoldTitles,
} from '../src/lib/topicTitles';
import { getPackPrompts } from '../src/shared/curatedPacks';
import { DUEL_CATEGORIES } from '../src/shared/duel';

let passed = 0;
let failed = 0;
function ok(cond: boolean, name: string) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`  FAIL: ${name}`);
  }
}

function phone(start: Record<string, string> = {}) {
  const map = new Map(Object.entries(start));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}
type Phone = ReturnType<typeof phone>;
let n = 0;
const answer = (p: Phone, right: boolean, times = 1) => {
  for (let i = 0; i < times; i++) recordTopicAnswer({ topic: 'football', questionId: `q${n++}`, right }, p);
};
const level = (p: Phone) => topicProgress(p)[0]?.level ?? 0;

// Topics
const sports = new Set(getPackPrompts('sports_classics').map((q) => q.id));
const all = getPackPrompts('all_star');
ok(all.every((q) => (topicOf(q) === 'sports') === sports.has(q.id)), 'the sports topic is exactly the sports pack, as in a duel');
ok(all.every((q) => (q.format === 'icebreaker' ? topicOf(q) === null : DUEL_CATEGORIES.includes(topicOf(q)!))), 'every question with a right answer has a topic');
const most = Math.max(...TITLE_LEVELS.map((l) => l.right));
ok(DUEL_CATEGORIES.every((c) => all.filter((q) => topicOf(q) === c).length >= most + 5), 'every topic has enough questions for the highest title');

// Earning
let p = phone();
answer(p, true, 4);
ok(level(p) === 0 && untoldTitles(p).length === 0, 'four right answers are not a title yet');
answer(p, true);
ok(level(p) === 1 && titleText(untoldTitles(p)[0], 'english') === 'Football fan', 'the fifth makes a fan');
markTitlesTold(untoldTitles(p), p);
ok(untoldTitles(p).length === 0, 'a title is announced once');
answer(p, true, 7);
ok(level(p) === 2 && titleText(untoldTitles(p)[0], 'swahili') === 'Mtaalamu wa Soka', 'twelve make an expert');
answer(p, false, 30);
ok(level(p) === 2, 'a title is never taken away');
answer(p, true, 8);
ok(level(p) === 2, 'twenty right answers are not enough for a legend after a bad run');
answer(p, true, 10);
ok(level(p) === 3 && topicProgress(p)[0].progress === 1, 'a legend once most of the latest answers are right');
const size = p.map.values().next().value!.length;
answer(p, true, 50);
ok(p.map.values().next().value!.length < size + 20, 'nothing more is stored after the last title');

p = phone();
for (let i = 0; i < 200; i++) answer(p, i % 4 === 0);
ok(level(p) === 1, 'guessing one in four never makes an expert');

p = phone();
for (let i = 0; i < 40; i++) recordTopicAnswer({ topic: 'football', questionId: `same${i % 3}`, right: true }, p);
ok(level(p) === 0, 'the same few questions over and over earn nothing');

p = phone();
for (let i = 0; i < 5; i++) recordTopicAnswer({ topic: 'football', questionId: 'one', right: false }, p);
ok(JSON.parse(p.map.values().next().value!).topics.football.recent.length === 1, 'reopening the page on one answer counts it once');

// Storage
for (const junk of ['', 'null', '[]', '{"topics":5}', '{"topics":{"football":{"right":5}}}', '{"topics":{"football":{"right":[1],"recent":["x"],"level":99,"told":-4}}}']) {
  p = phone({ tg_topic_titles_v1: junk });
  let threw = false;
  try {
    topicProgress(p);
    untoldTitles(p).forEach((t) => titleText(t, 'english'));
    answer(p, true);
  } catch {
    threw = true;
  }
  ok(!threw, `damaged storage is survived: ${junk}`);
}
const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
recordTopicAnswer({ topic: 'football', questionId: 'x', right: true }, blocked);
ok(topicProgress(blocked).length === 0, 'blocked storage does not stop the game');
ok(!/undefined/.test(titleShareText({ topic: 'roots', level: 3 }, 'https://x', 'swahili')), 'the share text is complete');

// Rooms
type Room = NonNullable<Parameters<typeof roomTopicAnswer>[0]>;
const room = (prompt: object, reveal: object = {}, rest: object = {}): Room =>
  ({
    phase: 'ROUND_REVEAL',
    received: { bluff: false, answer: true },
    currentPrompt: { id: 'fb-1', format: 'football', ...prompt },
    reveal: { correctAnswer: '', culturalNote: '', winners: [], ...reveal },
    ...rest,
  }) as unknown as Room;
const win = { winners: [{ playerId: 'me', name: 'Me', points: 5, reason: '' }] };
ok(roomTopicAnswer(room({}, win), 'me')?.right === true, 'a right answer in a room counts');
ok(roomTopicAnswer(room({}, win), 'you')?.right === false, 'somebody else winning is not a right answer');
ok(roomTopicAnswer(room({}, win, { received: { bluff: false, answer: false } }), 'me') === null, 'no answer, nothing counted');
ok(roomTopicAnswer(room({}, win, { phase: 'QUESTION_ACTIVE' }), 'me') === null, 'nothing is counted before the reveal');
for (const [name, extra] of Object.entries({
  "a host's own question": { ownCategory: 'Chama' },
  'an AI question': { isAiGenerated: true },
  'a nearest number question': { twistKind: 'closest_guess' },
  'an icebreaker': { format: 'icebreaker' },
})) {
  ok(roomTopicAnswer(room(extra, win), 'me') === null, `${name} does not count`);
}
const bluff = (voterIds: string[]) => ({ ...win, bluffOptions: [{ id: 'r', text: '', isReal: true, voterIds }] });
ok(roomTopicAnswer(room({ format: 'sheng_bluff' }, bluff([])), 'me')?.right === false, 'points for fooling others are not knowledge');
ok(roomTopicAnswer(room({ format: 'sheng_bluff' }, bluff(['me'])), 'me')?.right === true, 'finding the real meaning is');

console.log(`topicTitles: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
