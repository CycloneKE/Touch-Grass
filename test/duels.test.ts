/** The live friend duel: both phones together, fair marking, lost connections and fresh questions. */
import { dealDuel, Duels, joinRecent } from '../src/server/duels.ts';
import { getPackPrompts } from '../src/shared/curatedPacks.ts';
import { DUEL_CATEGORIES, DUEL_LENGTHS, duelPoints, normalizeDuelCategories, normalizeDuelLength } from '../src/shared/duel.ts';
import { FORMAT_META } from '../src/shared/types.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; console.log('  ok:', msg); }
  else { failed++; console.error('  FAIL:', msg); }
}
function section(name: string) { console.log(`\n# ${name}`); }
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function fakeSocket() {
  const sock: any = {
    OPEN: 1,
    readyState: 1,
    sent: [] as any[],
    send(raw: string) { this.sent.push(JSON.parse(raw)); },
    last(type: string) { return this.sent.filter((m: any) => m.type === type).at(-1); },
    get state() { return this.last('state')?.state; },
  };
  return sock;
}
const say = (hub: Duels, ws: any, msg: unknown) => hub.handleMessage(ws, JSON.stringify(msg));
const HOST = 'a'.repeat(32);
const FRIEND = 'b'.repeat(32);

function open(hub: Duels, extra = {}) {
  const host = fakeSocket();
  say(hub, host, { type: 'create', key: HOST, name: 'Otieno', avatar: 'simba', recent: [], categories: ['football'], length: 7, ...extra });
  return { host, code: host.state.code as string };
}
function visit(hub: Duels, code: string, key = FRIEND) {
  const ws = fakeSocket();
  say(hub, ws, { type: 'hello', code, key });
  return ws;
}
function join(hub: Duels, code: string, extra = {}) {
  const ws = visit(hub, code);
  say(hub, ws, { type: 'join', code, key: FRIEND, name: 'Wanjiku', avatar: 'chui', recent: [], ...extra });
  return ws;
}
const correctIn = (ws: any) => {
  const q = ws.state.question;
  const prompt = getPackPrompts('all_star').find((p) => p.id === q.id)!;
  return q.options.en.indexOf(prompt.options![prompt.correctIndex!]);
};

section('Both play at the same time');
{
  const hub = new Duels({ countdown: 5, question: 400, reveal: 400 });
  const { host, code } = open(hub);
  ok(host.state.phase === 'lobby' && host.state.players[1] === null, 'the host gets a link before any question is asked');
  say(hub, host, { type: 'start' });
  ok(host.state.phase === 'lobby', 'and cannot start alone');
  ok(hub.hostName(code) === 'Otieno', 'the link preview can name the host');

  const looking = visit(hub, code);
  ok(looking.last('invite').invite.hostName === 'Otieno' && host.state.players[1] === null, 'opening the link shows who is asking');
  const friend = join(hub, code);
  say(hub, friend, { type: 'start' });
  ok(friend.state.phase === 'lobby', 'only the host starts');
  ok(visit(hub, code, 'c'.repeat(32)).last('closed').reason === 'full', 'a third person is turned away');

  say(hub, host, { type: 'start' });
  ok(host.state.phase === 'countdown' && friend.state.phase === 'countdown', 'both count down together');
  await wait(20);
  ok(
    host.state.phase === 'question' && JSON.stringify(host.state.question) === JSON.stringify(friend.state.question),
    'both see the same question, with the choices in the same order'
  );
  ok(host.state.reveal === null && !JSON.stringify(host.state.question).includes('correct'), 'the answer is not sent with the question');

  const right = correctIn(host);
  say(hub, host, { type: 'answer', index: 0, choice: right });
  ok(friend.state.players[0].done && friend.state.players[0].choice === null, 'the friend sees that the host answered, not what');
  say(hub, host, { type: 'answer', index: 0, choice: (right + 1) % 4 });
  ok(host.state.yourChoice === right, 'an answer cannot be changed');
  say(hub, friend, { type: 'answer', index: 0, choice: 99 });
  say(hub, friend, { type: 'answer', index: 3, choice: 0 });
  ok(friend.state.phase === 'question' && friend.state.yourChoice === null, 'impossible answers are ignored');
  say(hub, friend, { type: 'answer', index: 0, choice: (right + 1) % 4 });
  ok(host.state.phase === 'reveal' && friend.state.reveal.correct === right, 'the answer shows once both are in, without waiting for the clock');
  ok(host.state.players[0].score >= 150 && host.state.players[1].score === 0, 'the right answer scores and the wrong one does not');

  say(hub, host, { type: 'next', index: 0 });
  ok(host.state.phase === 'reveal', 'one "next" waits for the other');
  say(hub, friend, { type: 'next', index: 0 });
  ok(host.state.phase === 'question' && host.state.index === 1, 'two move on together');
  await wait(430);
  ok(host.state.phase === 'reveal' && host.state.players[0].marks.join() === '1,0', 'the clock ends a question nobody answers');
  await wait(430);
  ok(host.state.index === 2, 'and the reveal moves on by itself');
}

/** Plays to the end with the host always right and the friend always wrong. */
function playOut(hub: Duels, host: any, friend: any): string[] {
  const ids: string[] = [];
  for (let i = 0; i < 40 && host.state.phase !== 'final'; i++) {
    const { index } = host.state;
    ids.push(host.state.question.id);
    const right = correctIn(host);
    say(hub, host, { type: 'answer', index, choice: right });
    say(hub, friend, { type: 'answer', index, choice: right === 0 ? 1 : 0 });
    say(hub, host, { type: 'next', index });
    say(hub, friend, { type: 'next', index });
  }
  return ids;
}

section('The end and a rematch');
{
  const hub = new Duels({ countdown: 5 });
  const { host, code } = open(hub);
  const friend = join(hub, code);
  say(hub, host, { type: 'start' });
  await wait(20);
  const first = playOut(hub, host, friend);
  ok(first.length === 7 && new Set(first).size === 7, 'seven different questions when seven were chosen');
  ok(friend.state.phase === 'final' && friend.state.players[0].wins === 1, 'the win is counted');
  say(hub, friend, { type: 'settings', categories: ['roots'], length: 20 });
  ok(host.state.length === 7, 'the friend cannot change the questions');
  say(hub, friend, { type: 'rematch' });
  ok(host.state.players[1].wantsRematch && host.state.phase === 'final', 'a rematch needs both');
  say(hub, host, { type: 'settings', categories: ['football'], length: 12 });
  ok(!host.state.players[1].wantsRematch, 'and is asked for again when the host changes the questions');
  say(hub, friend, { type: 'rematch' });
  say(hub, host, { type: 'rematch' });
  ok(host.state.phase === 'countdown' && host.state.players[0].score === 0, 'then it starts from nil');
  await wait(20);
  const second = playOut(hub, host, friend);
  ok(second.length === 12 && !second.some((id) => first.includes(id)), 'with twelve questions not asked in the first duel');
  ok(host.state.players[0].wins === 2 && host.state.game === 2, 'and the wins add up');
}

section('Losing the connection');
{
  const hub = new Duels({ countdown: 5, question: 30, reveal: 30 });
  const { host, code } = open(hub);
  hub.handleClose(host);
  const friend = join(hub, code);
  ok(friend.state.players[0].online === false, 'the friend is told that the host is away');
  const back = visit(hub, code, HOST);
  ok(back.state.you === 0 && back.state.players[1].name === 'Wanjiku', 'the host comes back from WhatsApp to the same place');

  hub.handleClose(friend);
  const other = visit(hub, code, 'd'.repeat(32));
  say(hub, other, { type: 'join', code, key: 'd'.repeat(32), name: 'Wanjiku', avatar: 'chui', recent: [] });
  ok(other.state?.you === 1, 'before the start, a friend who left can join from another browser');

  say(hub, back, { type: 'start' });
  await wait(20);
  hub.handleClose(other);
  await wait(80);
  ok(back.state.phase === 'paused' && back.state.index === 1, 'the duel waits instead of running on without the friend');
  ok(visit(hub, code, 'e'.repeat(32)).last('closed').reason === 'full', 'nobody else can take the place now');
  const again = visit(hub, code, 'd'.repeat(32));
  ok(back.state.phase === 'countdown', 'and carries on when they return');
  await wait(20);
  ok(again.state.phase === 'question' && again.state.index === 1, 'from the next question');
  hub.handleClose(again);
  await wait(80);
  say(hub, back, { type: 'finish' });
  ok(back.state.phase === 'final', 'the one who is left can end it');

  const second = visit(hub, code, HOST);
  ok(back.last('closed').reason === 'moved' && second.state.phase === 'final', 'opening it on a second page closes the first');
  hub.handleClose(back);
  ok(second.state.players[0].online, 'and the closed page changes nothing');
  ok(visit(hub, 'zzzzzzzz').last('closed').reason === 'gone', 'an old link says the duel is over');
  for (const raw of ['', 'null', '7', '{"type":"hello"}', '{"type":"create"}', '{"type":"join","code":{}}']) hub.handleMessage(fakeSocket(), raw);
  ok(true, 'broken messages do no harm');
}

section('Names');
{
  const hub = new Duels();
  const { host, code } = open(hub, { name: 'malaya', avatar: 'nothing' });
  ok(host.state.players[0].name === 'Sunny Guest' && host.state.players[0].avatar === 'simba', 'a rude name and an unknown animal are replaced');
  ok(join(hub, code, { name: 'sunny guest' }).state.players[1].name === 'sunny guest 2', 'two players never share a name');
}

section('Categories and fresh questions');
{
  ok(
    Object.keys(FORMAT_META).every((f) => f === 'icebreaker' || (DUEL_CATEGORIES as string[]).includes(f)),
    'every round with right answers can be played in a duel'
  );
  const longest = Math.max(...DUEL_LENGTHS);
  const short = DUEL_CATEGORIES.filter((c) => {
    const deck = dealDuel([c], longest, []);
    return deck.length !== longest || new Set(deck.map((p) => p.id)).size !== longest;
  });
  ok(short.length === 0, `every category alone fills the longest duel (${short.join(', ') || 'none short'})`);
  const sports = new Set(getPackPrompts('sports_classics').map((p) => p.id));
  ok(dealDuel(['sports'], 12, []).every((p) => sports.has(p.id)), 'Kenyan Sports asks only about Kenyan sports');
  ok(dealDuel(['movies', 'roots'], 12, []).every((p) => p.format === 'movies' || p.format === 'roots'), 'a mix keeps to the chosen categories');
  ok(new Set(dealDuel([], 12, []).map((p) => p.format)).size >= 9, 'a mix of everything is varied');
  ok(
    [...Array(30)].every(() => dealDuel([], 20, []).every((p) => p.options && p.options.length >= 2 && p.format !== 'icebreaker')),
    'every question has choices to pick from'
  );

  ok(joinRecent(['a', 'b', 'c'], ['x', 'b']).join() === 'a,x,b,c' || joinRecent(['a', 'b', 'c'], ['x', 'b']).join() === 'a,x,c,b', 'the two memories join oldest first, once each');
  // Neither friend should meet something they have seen, whichever of the two saw it.
  const seen: string[] = [];
  let repeats = 0;
  for (let i = 0; i < 40; i++) {
    const deck = dealDuel([], 12, joinRecent(seen.filter((_, n) => n % 2 === 0), seen.filter((_, n) => n % 2 === 1)));
    repeats += deck.filter((p) => seen.includes(p.id)).length;
    seen.push(...deck.map((p) => p.id));
  }
  ok(repeats === 0, `forty mixed duels in a row without a repeat (${repeats})`);

  ok(normalizeDuelCategories(['football', 'icebreaker', 'x', 'football']).join() === 'football', 'unknown categories are dropped');
  ok(normalizeDuelCategories([...DUEL_CATEGORIES]).length === 0, 'all categories is the same as everything');
  ok(normalizeDuelLength(5000) === 12, 'an odd length becomes the standard one');
  ok(duelPoints(true, 1) === 270 && duelPoints(true, 0) === 150 && duelPoints(false, 1) === 0, 'a right answer earns more when it is quick');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
