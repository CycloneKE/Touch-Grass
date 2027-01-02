/**
 * Sending a riddle needs an account. Starts the real server, without a database.
 *   npm test
 */
import { saveSocialSession, SESSION_COOKIE_NAME } from '../src/server/oauthHelpers.ts';

const PORT = 3977;
process.env.PORT = String(PORT);
process.env.FIREBASE_SERVICE_ACCOUNT_JSON = '';
await import('../server.ts');

const base = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 100; i++) {
  if (await fetch(`${base}/api/health`).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 100));
}

let failed = 0;
function ok(cond: boolean, msg: string) {
  if (!cond) failed++;
  console.log(`  ${cond ? 'ok' : 'FAIL'}: ${msg}`);
}

for (const who of ['amina', 'baraka']) {
  saveSocialSession(`session-${who}`, 'token', {
    id: who,
    provider: 'github',
    displayName: who,
    email: `${who}@example.com`,
    handle: who,
    avatarUrl: null,
  });
}

let n = 0;
const send = (headers: Record<string, string> = {}) =>
  fetch(`${base}/api/community-riddles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({
      riddle: `Nyumba yangu haina mlango ${++n}`,
      answer: 'Yai',
      authorName: 'Amina',
      county: 'Lamu',
      contact: 'amina@example.com',
      consentConfirmed: true,
      deviceId: `device-${n}-abcdef`,
    }),
  });
const as = (who: string) => ({ Cookie: `${SESSION_COOKIE_NAME}=session-${who}` });

console.log('\n# Sending a riddle needs an account');
const guest = await send();
ok(guest.status === 401, 'a guest is refused');
ok(/sign in/i.test(((await guest.json()) as { error: string }).error), 'and is told to sign in');
ok((await send(as('nobody'))).status === 401, 'an ended or made-up session is refused');
ok((await send({ Authorization: 'Bearer made-up' })).status === 401, 'a made-up Google proof is refused');
for (let i = 1; i <= 3; i++) ok((await send(as('amina'))).status === 201, `signed in: riddle ${i} is accepted`);
ok((await send(as('amina'))).status === 429, 'a fourth riddle in a day is refused, even from a new device');
ok((await send(as('baraka'))).status === 201, 'another account on the same network can still send');
ok((await fetch(`${base}/api/community-riddles`)).ok, 'the thank-you list stays open to everyone');

process.exit(failed ? 1 : 0);
