import { CalendarCheck, House, Person, Users } from '../icons';

interface PhoneNavProps {
  at: 'home' | 'profile';
  onHome: () => void;
  onHost: () => void;
  onDaily: () => void;
  onProfile: () => void;
}

/** The bar along the bottom of a phone, for the places a player goes between games. */
export function PhoneNav({ at, onHome, onHost, onDaily, onProfile }: PhoneNavProps) {
  const items = [
    { key: 'home', label: 'Home', Icon: House, press: onHome },
    { key: 'host', label: 'Host', Icon: Users, press: onHost },
    { key: 'daily', label: 'Daily quiz', Icon: CalendarCheck, press: onDaily },
    { key: 'profile', label: 'Profile', Icon: Person, press: onProfile },
  ];
  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <div aria-hidden="true" className="md:hidden h-20" />
      <nav
        aria-label="Quick links"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 rounded-t-3xl bg-bar shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        {items.map(({ key, label, Icon, press }) => (
          <button
            key={key}
            type="button"
            onClick={press}
            aria-current={key === at ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 min-h-[48px] text-xs font-bold cursor-pointer ${key === at ? 'text-fg' : 'text-muted'}`}
          >
            <span className={`w-14 h-7 rounded-full flex items-center justify-center ${key === at ? 'bg-gold text-ink' : ''}`}>
              <Icon className="w-5 h-5" />
            </span>
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
