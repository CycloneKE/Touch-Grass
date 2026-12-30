/**
 * Duel hour: one hour a day when everybody who wants to play a stranger comes at the same time, so
 * that each finds somebody. It is an invitation, not a gate: "Anyone online" works all day.
 *
 * Kenya is three hours ahead of UTC all year, so the hour is kept in UTC. It is then the same
 * moment on every phone, whatever time zone the phone is set to.
 */
import { BRAND_NAME } from './brand.ts';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** 18:00 UTC is 9 PM in Kenya. The words "9 PM" and the short address below must agree with it. */
const START_MS = 18 * HOUR_MS;

/** Short enough to say aloud. Opens "Anyone online". */
export const DUEL_HOUR_PATH = '/9pm';
export const DUEL_HOUR_CALENDAR_PATH = '/api/duel-hour.ics';

export interface DuelHour {
  on: boolean;
  /** This hour while it is on, otherwise the next one. In milliseconds, like Date.now(). */
  startsAt: number;
  endsAt: number;
}

export function duelHourAt(now: number): DuelHour {
  const today = Math.floor(now / DAY_MS) * DAY_MS + START_MS;
  const startsAt = now < today + HOUR_MS ? today : today + DAY_MS;
  return { on: now >= startsAt, startsAt, endsAt: startsAt + HOUR_MS };
}

/** "2 h 5 min", "12 min" or "40 s". Minutes are rounded up, so it never says 0. */
export function describeWait(ms: number, swahili: boolean): string {
  if (ms < 60_000) {
    const seconds = Math.max(1, Math.ceil(ms / 1000));
    return swahili ? `sekunde ${seconds}` : `${seconds} s`;
  }
  const minutes = Math.ceil(ms / 60_000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const parts = swahili ? [h && `saa ${h}`, m && `dakika ${m}`] : [h && `${h} h`, m && `${m} min`];
  return parts.filter(Boolean).join(swahili ? ' na ' : ' ');
}

/** 20270102T180000Z */
const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d{3}/g, '');

const EVENT_TITLE = `${BRAND_NAME} duel hour`;
const eventText = (url: string) => `Open ${url} and we find you somebody to duel.`;

/** Opens Google Calendar with a daily event filled in. The person still has to press Save there. */
export function googleCalendarHref(now: number, url: string): string {
  const { startsAt, endsAt } = duelHourAt(now);
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: EVENT_TITLE,
    dates: `${stamp(startsAt)}/${stamp(endsAt)}`,
    ctz: 'Africa/Nairobi',
    recur: 'RRULE:FREQ=DAILY',
    details: eventText(url),
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

/** The same event as a file, which is what an iPhone's own calendar opens. It rings ten minutes before. */
export function duelHourCalendar(now: number, url: string): string {
  const { startsAt, endsAt } = duelHourAt(now);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Duel hour//EN',
    'BEGIN:VEVENT',
    // Always the same, so that adding it twice does not ring twice.
    `UID:duel-hour@${new URL(url).hostname}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(startsAt)}`,
    `DTEND:${stamp(endsAt)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${EVENT_TITLE}`,
    // Lines may be 75 bytes at most; a longer one goes on after a space.
    `DESCRIPTION:${eventText(url)}`.replace(/.{70}/g, '$&\r\n '),
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${EVENT_TITLE}`,
    'TRIGGER:-PT10M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** It may be read days later, so it never says "now" or "tonight". */
export function duelHourInvite(url: string, swahili: boolean): string {
  return swahili
    ? `Saa ya mapambano kwenye ${BRAND_NAME}: kila siku saa tatu usiku (9 PM), saa za Kenya. Maswali 7 dhidi ya mtu yeyote aliye mtandaoni. Tukutane huko: ${url}`
    : `Duel hour on ${BRAND_NAME}: every night at 9 PM, Kenyan time. 7 questions against whoever is online. See you there: ${url}`;
}
