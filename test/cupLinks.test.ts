/** The moderator's phone in the pub cup: who gets control, who does not, and what survives. */
import { CupLinks } from '../src/server/cupLinks.ts';
import { buildCupSnapshot } from '../src/shared/cupLink.ts';
import { advanceMatchResult, createBracketTournament } from '../src/shared/bracketEngine.ts';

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
    close() { this.readyState = 3; },
    last(type: string) { return this.sent.filter((m: any) => m.type === type).at(-1); },
  };
  return sock;
}

const LINK = 'a'.repeat(32);
const TV_KEY = 'b'.repeat(32);
const say = (hub: CupLinks, ws: any, msg: unknown) => hub.handleMessage(ws, JSON.stringify(msg));
function openTv(hub: CupLinks, extra = {}) {
  const tv = fakeSocket();
  say(hub, tv, { type: 'tv:open', linkId: LINK, tvKey: TV_KEY, ...extra });
  return tv;
}
function scan(hub: CupLinks, phoneKey?: string) {
  const phone = fakeSocket();
  say(hub, phone, { type: 'phone:hello', linkId: LINK, phoneKey });
  return phone;
}
const command = { type: 'phone:command', command: { kind: 'show', screen: 'standings' } };

section('A player who scans the code gets no control');
{
  const hub = new CupLinks();
  const tv = openTv(hub);
  const player = scan(hub);
  const moderator = scan(hub);
  const [first, second] = tv.last('link').requests;
  ok(first.number !== second.number, 'every waiting phone has its own number');
  ok(moderator.last('number').number === second.number, 'the phone and the TV show the same number');
  say(hub, player, command);
  say(hub, player, { type: 'tv:accept', requestId: first.id });
  ok(!tv.last('command') && !tv.last('paired'), 'a waiting phone can neither send commands nor accept itself');

  say(hub, tv, { type: 'tv:accept', requestId: second.id });
  const key = moderator.last('paired').phoneKey;
  ok(/^[a-f0-9]{32}$/.test(key) && tv.last('paired').phoneKey === key, 'the chosen phone and the TV get the key');
  ok(player.last('refused').reason === 'taken' && !player.last('paired'), 'the other phone is turned away');
  say(hub, player, command);
  ok(!tv.last('command'), 'and still cannot send commands');
  say(hub, moderator, command);
  ok(tv.last('command').command.screen === 'standings', 'the chosen phone can');
  ok(scan(hub).last('refused').reason === 'taken', 'nobody can ask after that');
  ok(scan(hub, 'c'.repeat(32)).last('refused').reason === 'taken', 'nor with a made-up key');

  say(hub, tv, { type: 'tv:snapshot', snapshot: { title: 'Cup' } });
  ok(moderator.last('snapshot').snapshot.title === 'Cup' && !player.last('snapshot'), 'answers only go to the chosen phone');

  const fakeTv = fakeSocket();
  say(hub, fakeTv, { type: 'tv:open', linkId: LINK, tvKey: 'd'.repeat(32) });
  ok(fakeTv.last('refused') !== undefined, 'nobody can pose as the TV');
}

section('Losing the connection');
{
  const hub = new CupLinks();
  const tv = openTv(hub);
  const phone = scan(hub);
  say(hub, tv, { type: 'tv:accept', requestId: tv.last('link').requests[0].id });
  const phoneKey = phone.last('paired').phoneKey;
  hub.handleClose(phone);
  ok(tv.last('link').phoneOnline === false, 'the TV is told that the phone is gone');
  const back = scan(hub, phoneKey);
  ok(back.last('connected').tvOnline && tv.last('link').phoneOnline, 'the same phone comes back without a new number');

  const early = scan(hub, phoneKey);
  ok(back.last('replaced') !== undefined, 'a second connection of the phone replaces the first');
  hub.handleClose(back);
  ok(tv.last('link').phoneOnline === true, 'closing the replaced one changes nothing');

  hub.handleClose(tv);
  ok(early.last('connected').tvOnline === false, 'the phone is told that the TV is gone');

  const restarted = new CupLinks();
  ok(scan(restarted, phoneKey).last('waiting') !== undefined, 'after a server restart the phone waits for the TV');
  openTv(restarted, { phoneKey });
  ok(scan(restarted, phoneKey).last('connected')?.tvOnline === true, 'and is let in again once the TV is back');
}

section('Changing phones and flooding');
{
  const hub = new CupLinks();
  const tv = openTv(hub);
  const phone = scan(hub);
  say(hub, tv, { type: 'tv:accept', requestId: tv.last('link').requests[0].id });
  say(hub, tv, { type: 'tv:end' });
  ok(phone.last('refused').reason === 'ended', 'the old phone is told it no longer has control');
  const before = tv.sent.length;
  say(hub, phone, command);
  ok(tv.sent.length === before, 'and its commands go nowhere');

  const busy = new CupLinks();
  const tv2 = openTv(busy);
  const phones = Array.from({ length: 8 }, () => scan(busy));
  ok(tv2.last('link').requests.length === 6 && phones[7].last('refused').reason === 'busy', 'at most six phones can wait');
  busy.handleClose(phones[0]);
  ok(tv2.last('link').requests.length === 5, 'a phone that leaves stops waiting');
  for (const raw of ['', 'null', '7', '{"type":"phone:hello"}', '{"type":"tv:open","linkId":{}}']) {
    busy.handleMessage(fakeSocket(), raw);
  }
  ok(true, 'broken messages do no harm');
}

section('What the phone is shown');
{
  const cup = createBracketTournament({
    teamNames: ['A', 'B', 'C', 'D'], teamCount: 4, seedingMode: 'seeded', packId: 'pub_night',
  });
  const options = { tvScreen: 'bracket' as const, origin: 'https://x' };
  ok(buildCupSnapshot(null, options).stage === 'setup', 'setup before the cup starts');
  ok(buildCupSnapshot(cup, options).matches.length === 2, 'only matches whose teams are known');
  let done = cup;
  for (let i = 0; i < 4; i++) {
    const next = done.matches.find((m) => m.status === 'pending' && m.teamA && m.teamB);
    if (next) done = advanceMatchResult(done, next.id, { winnerId: next.teamA!.id, scoreA: 1, scoreB: 0 });
  }
  const end = buildCupSnapshot(done, options);
  ok(end.stage === 'finished' && end.champion === 'A' && Boolean(end.shareText), 'the champion and a text to share at the end');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
