import { CalendarCheck, House, Person, Plus, Trophy } from '../icons';

interface PhoneNavProps {
  at: 'home' | 'profile';
  onHome: () => void;
  onHost: () => void;
  onDaily: () => void;
  onBoards: () => void;
  onProfile: () => void;
}

/** The bar along the bottom of a phone, with hosting as the big button in the middle. */
export function PhoneNav({ at, onHome, onHost, onDaily, onBoards, onProfile }: PhoneNavProps) {
  const items = [
    { key: 'home', label: 'Home', Icon: House, press: onHome },
    { key: 'daily', label: 'Daily', Icon: CalendarCheck, press: onDaily },
    { key: 'host', label: 'Host', Icon: Plus, press: onHost },
    { key: 'boards', label: 'Boards', Icon: Trophy, press: onBoards },
    { key: 'profile', label: 'Profile', Icon: Person, press: onProfile },
  ];
  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <div aria-hidden="true" className="md:hidden h-20" />
      <nav
        aria-label="Quick links"
        className="phone-nav md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-end pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        {items.map(({ key, label, Icon, press }) => {
          const here = key === at;
          const host = key === 'host';
          return (
            <button
              key={key}
              type="button"
              onClick={press}
              aria-current={here ? 'page' : undefined}
              className={`flex flex-col items-center justify-end gap-1 min-h-[48px] text-xs font-bold cursor-pointer ${here || host ? 'text-fg' : 'text-muted'}`}
            >
              {host ? (
                <span className="phone-nav-host -mt-7 size-[3.6rem] rounded-full bg-gold text-ink flex items-center justify-center">
                  <Icon className="w-7 h-7" />
                </span>
              ) : (
                <span className={`h-7 flex items-center justify-center ${here ? 'text-gold' : ''}`}>
                  <Icon className="w-6 h-6" />
                </span>
              )}
              {label}
            </button>
          );
        })}
      </nav>
    </>
  );
}
