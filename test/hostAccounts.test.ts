/**
 * Host accounts and the daily AI round allowance.
 *   npm test
 */
import {
  AI_DAILY_LIMITS,
  AiAllowance,
  aiLimitMessage,
  allowanceKey,
  nairobiDayKey,
  nextNairobiMidnight,
} from '../src/server/aiAllowance.ts';
import {
  activePass,
  HostAccountStore,
  hostAccountIdFor,
  PASS_DURATION_MS,
  type HostAccount,
  type HostAccountPersistence,
} from '../src/server/hostAccounts.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ok: ${msg}`);
  } else {
    failed++;
    console.log(`  FAIL: ${msg}`);
  }
}
function section(name: string) {
  console.log(`\n# ${name}`);
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
// 19 Dec 2026, 10:00 in Nairobi (07:00 UTC).
const T0 = Date.UTC(2026, 11, 19, 7, 0, 0);

section('Nairobi day');
{
  ok(nairobiDayKey(T0) === '2026-12-19', 'morning in Nairobi is the same calendar day');
  // 22:30 UTC on 19 Dec is already 01:30 on 20 Dec in Nairobi.
  ok(nairobiDayKey(Date.UTC(2026, 11, 19, 22, 30)) === '2026-12-20', 'the day turns at Nairobi midnight, not UTC midnight');
  ok(nextNairobiMidnight(T0) === Date.UTC(2026, 11, 19, 21, 0), 'reset time is 21:00 UTC, which is Nairobi midnight');
}

section('Daily AI allowance');
{
  ok(
    AI_DAILY_LIMITS.guest < AI_DAILY_LIMITS.free && AI_DAILY_LIMITS.free < AI_DAILY_LIMITS.pass,
    'guests get fewer AI rounds than signed-in hosts, who get fewer than pass holders'
  );

  const a = new AiAllowance();
  const guest = allowanceKey(null, '41.90.1.1');
  ok(guest === 'ip:41.90.1.1', 'guests are counted by internet address');
  ok(allowanceKey('google_abc', '41.90.1.1') === 'acct:google_abc', 'signed-in hosts are counted by account');

  ok(a.reserve(guest, 'guest', T0).ok, 'a guest can use their first AI round');
  const second = a.reserve(guest, 'guest', T0);
  ok(!second.ok && second.status.remaining === 0, 'a guest is stopped after their daily limit');

  const host = allowanceKey('google_abc', '41.90.1.1');
  for (let i = 0; i < AI_DAILY_LIMITS.free; i++) a.reserve(host, 'free', T0);
  ok(!a.reserve(host, 'free', T0).ok, 'a free host is stopped after their daily limit');
  ok(a.reserve(host, 'pass', T0).ok, 'buying a pass mid-day raises the limit straight away');

  ok(a.status(guest, 'guest', T0 + 15 * HOUR).remaining === AI_DAILY_LIMITS.guest, 'the allowance is full again after Nairobi midnight');

  const b = new AiAllowance();
  const k = allowanceKey('x', '1.1.1.1');
  b.reserve(k, 'free', T0);
  b.refund(k, T0);
  ok(b.status(k, 'free', T0).used === 0, 'a failed AI round is given back');
  b.refund(k, T0);
  ok(b.status(k, 'free', T0).used === 0, 'refunds never go below zero');

  ok(/sign in/i.test(aiLimitMessage('guest')), 'the guest limit message suggests signing in');
  ok(!/sign in/i.test(aiLimitMessage('free')), 'signed-in hosts are not told to sign in');
}

section('Host accounts and passes');
{
  ok(hostAccountIdFor({ provider: 'google', id: 'Ab12' }) === 'google_Ab12', 'account id combines provider and user id');
  ok(
    /^[A-Za-z0-9_-]+$/.test(hostAccountIdFor({ provider: 'github', id: 'a/b c.d' })),
    'account id is safe to use as a database document id'
  );

  const saved: HostAccount[] = [];
  const persistence: HostAccountPersistence = {
    loadHostAccounts: async () => [],
    saveHostAccount: async (acc) => {
      saved.push(acc);
    },
  };
  const store = new HostAccountStore(persistence);
  const who = { id: 'u1', provider: 'google', displayName: 'Wanjiru', email: 'w@example.com' };

  const acc = store.getOrCreate(who, T0);
  ok(saved.length === 1, 'a new host account is saved');
  store.getOrCreate(who, T0 + 5 * 60 * 1000);
  ok(saved.length === 1, 'routine visits within the hour are not saved again');
  store.getOrCreate({ ...who, displayName: 'Wanjiru K' }, T0 + 6 * 60 * 1000);
  ok(saved.length === 2 && store.get(acc.id)?.displayName === 'Wanjiru K', 'a changed name is saved');

  ok(activePass(acc, T0) === null, 'a new host has no pass');
  store.grantPass(acc.id, 'night', 'admin', undefined, T0);
  ok(activePass(acc, T0 + HOUR)?.kind === 'night', 'a night pass is active straight away');
  ok(activePass(acc, T0 + PASS_DURATION_MS.night + 1) === null, 'a night pass ends after 24 hours');

  store.grantPass(acc.id, 'month', 'admin', undefined, T0 + HOUR);
  const month = acc.passes.find((p) => p.kind === 'month')!;
  ok(month.startsAt === T0 + PASS_DURATION_MS.night, 'a second pass starts when the first ends, so no time is wasted');
  ok(activePass(acc, T0 + 2 * DAY)?.kind === 'month', 'the month pass takes over after the night pass');

  ok(store.grantPass('nobody', 'night', 'admin') === null, 'giving a pass to an unknown account does nothing');

  const restored = new HostAccountStore({
    loadHostAccounts: async () => [{ ...acc }],
    saveHostAccount: async () => {},
  });
  await restored.load();
  ok(restored.get(acc.id)?.passes.length === 2, 'accounts and passes survive a server restart');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
