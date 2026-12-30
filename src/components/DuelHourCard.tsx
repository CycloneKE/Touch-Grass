import { useDuelHour } from '../lib/useDuelHour';
import { isIOS } from '../lib/usePWAInstall';
import { buildWhatsAppChatHref } from '../lib/whatsappShare';
import {
  describeWait,
  DUEL_HOUR_CALENDAR_PATH,
  DUEL_HOUR_PATH,
  duelHourAt,
  duelHourInvite,
  googleCalendarHref,
} from '../shared/duelHour';
import { CalendarPlus, Share2 } from './icons';

/** 9 PM in Kenya on this phone's own clock, or null if that is also 9 PM. */
function localStart(): string | null {
  const start = new Date(duelHourAt(Date.now()).startsAt);
  if (start.getHours() === 21 && start.getMinutes() === 0) return null;
  return start.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
}

const BUTTON = 'min-h-[48px] px-3 rounded-xl font-bold text-base flex items-center justify-center gap-2 text-center';

/**
 * When to come to find a stranger. The game sends no notifications, so the reminder is the
 * player's own calendar, and WhatsApp brings the others.
 */
export function DuelHourCard({ say }: { say: (en: string, sw: string) => string }) {
  const { on, msLeft } = useDuelHour();
  const wait = say(describeWait(msLeft, false), describeWait(msLeft, true));
  const local = localStart();
  const url = `${window.location.origin}${DUEL_HOUR_PATH}`;
  return (
    <section className={`p-5 rounded-2xl space-y-4 text-left ${on ? 'bg-pick ring-3 ring-gold' : 'bg-panel'}`}>
      <div className="space-y-1">
        <h2 className="text-xl font-display">
          {on
            ? say('Duel hour is on', 'Saa ya mapambano imeanza')
            : say('Duel hour: every night at 9 PM', 'Saa ya mapambano: kila siku saa tatu usiku')}
        </h2>
        <p className="text-base text-soft">
          {on
            ? say(
                `This is the time to find somebody. ${wait} left.`,
                `Huu ndio wakati wa kupata mpinzani. Imebaki ${wait}.`
              )
            : say(
                `Come when the others come, and find somebody to play. Starts in ${wait}.`,
                `Njoo wakati mmoja na wengine ili upate mpinzani. Inaanza baada ya ${wait}.`
              )}
          {local &&
            say(` 9 PM in Kenya is ${local} on your phone.`, ` Saa tatu usiku Kenya ni ${local} kwenye simu yako.`)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <a
          // An iPhone opens the file in its own calendar. Everybody else gets Google Calendar.
          {...(isIOS
            ? { href: DUEL_HOUR_CALENDAR_PATH }
            : { href: googleCalendarHref(Date.now(), url), target: '_blank', rel: 'noopener noreferrer' })}
          className={`${BUTTON} bg-raised`}
        >
          <CalendarPlus className="w-5 h-5 shrink-0" />
          {say('Remind me', 'Nikumbushe')}
        </a>
        <a
          href={buildWhatsAppChatHref(say(duelHourInvite(url, false), duelHourInvite(url, true)))}
          target="_blank"
          rel="noopener noreferrer"
          className={`${BUTTON} bg-[#25D366] text-[#0b1f13]`}
        >
          <Share2 className="w-5 h-5 shrink-0" />
          {say('Invite others', 'Alika wengine')}
        </a>
      </div>
    </section>
  );
}
