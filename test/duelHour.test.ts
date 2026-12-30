/** Duel hour: 9 to 10 PM in Kenya, on every phone, with reminders that carry the right time. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withLinkPreview } from '../src/server/linkPreview.ts';
import {
  describeWait,
  DUEL_HOUR_PATH,
  duelHourAt,
  duelHourCalendar,
  duelHourInvite,
  googleCalendarHref,
} from '../src/shared/duelHour.ts';

const nairobi = (time: string) => Date.parse(`${time}+03:00`);
const iso = (at: number) => new Date(at).toISOString();
const URL_9PM = `https://play.example.com${DUEL_HOUR_PATH}`;

// On from 9 PM exactly until 10 PM exactly.
assert.equal(duelHourAt(nairobi('2026-12-30T20:59:59')).on, false);
assert.equal(duelHourAt(nairobi('2026-12-30T21:00:00')).on, true);
assert.equal(duelHourAt(nairobi('2026-12-30T21:59:59')).on, true);
assert.equal(duelHourAt(nairobi('2026-12-30T22:00:00')).on, false);

// The next one: tonight, tomorrow, and across midnight in Kenya and in UTC, and across a new year.
for (const [now, start] of [
  ['2026-12-30T08:00:00', '2026-12-30T21:00:00'],
  ['2026-12-30T21:30:00', '2026-12-30T21:00:00'],
  ['2026-12-30T22:00:00', '2026-12-31T21:00:00'],
  ['2026-12-31T00:30:00', '2026-12-31T21:00:00'],
  ['2026-12-31T02:59:00', '2026-12-31T21:00:00'],
  ['2026-12-31T23:00:00', '2027-01-01T21:00:00'],
]) {
  assert.equal(iso(duelHourAt(nairobi(now)).startsAt), iso(nairobi(start)), now);
}

assert.equal(describeWait(125 * 60_000, false), '2 h 5 min');
assert.equal(describeWait(120 * 60_000, false), '2 h');
assert.equal(describeWait(61_000, false), '2 min');
assert.equal(describeWait(60_000, false), '1 min');
assert.equal(describeWait(400, false), '1 s');
assert.equal(describeWait(125 * 60_000, true), 'saa 2 na dakika 5');

// Both calendars get 9 PM Kenyan time, every day.
const now = nairobi('2026-12-30T22:30:00');
const google = new URL(googleCalendarHref(now, URL_9PM)).searchParams;
assert.equal(google.get('dates'), '20261231T180000Z/20261231T190000Z');
assert.equal(google.get('recur'), 'RRULE:FREQ=DAILY');
assert.ok(google.get('details')!.includes(URL_9PM));
const file = duelHourCalendar(now, URL_9PM);
assert.ok(file.includes('\r\nDTSTART:20261231T180000Z\r\nDTEND:20261231T190000Z\r\nRRULE:FREQ=DAILY\r\n'));
assert.ok(file.split('\r\n').every((line) => Buffer.byteLength(line) <= 75), 'no line is too long');
assert.ok(!file.replaceAll('\r\n', '').includes('\n') && file.endsWith('END:VCALENDAR\r\n'));
assert.ok(file.replaceAll('\r\n ', '').includes(`DESCRIPTION:Open ${URL_9PM} and`), 'a folded line reads back whole');

// A message is often read on another day.
for (const sw of [false, true]) {
  const text = duelHourInvite(URL_9PM, sw);
  assert.ok(text.includes('9 PM') && text.endsWith(URL_9PM));
}

// The link shows the hour in WhatsApp, and stays out of search results next to /duel.
const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const page = withLinkPreview(shell, 'https://play.example.com', DUEL_HOUR_PATH);
assert.ok(page.includes('og:title" content="Duel hour: every night at 9 PM, Kenyan time"'));
assert.ok(page.includes('noindex'));

console.log('duel hour: all checks passed');
