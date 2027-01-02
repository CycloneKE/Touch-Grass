import type { ReactNode } from 'react';
import { Smartphone, Tv, Users } from '../components/icons';
import { ScreenHeader } from '../components/kit/ScreenHeader';
import { useTvTextSize } from '../lib/useTvTextSize';

interface WhereToPlayViewProps {
  onSharedScreen: () => void;
  onPhones: () => void;
  onOnePhone: () => void;
  onExitHome: () => void;
}

/** The first question after "Host a game". A shared screen comes first, so on a TV one press of OK is enough. */
export function WhereToPlayView({ onSharedScreen, onPhones, onOnePhone, onExitHome }: WhereToPlayViewProps) {
  useTvTextSize();
  const choices: Array<{ title: string; line: string; icon: ReactNode; open: () => void }> = [
    {
      title: 'On a TV or laptop',
      line: 'Open this page on the big screen. It shows the questions, and everyone answers on their phone.',
      icon: <Tv className="w-9 h-9" />,
      open: onSharedScreen,
    },
    {
      title: 'On our phones',
      line: 'No TV. Everyone sees the questions and answers on their own phone, and you play too.',
      icon: <Users className="w-9 h-9" />,
      open: onPhones,
    },
    {
      title: 'Pass one phone',
      line: 'Take turns on this phone. Nobody else needs one.',
      icon: <Smartphone className="w-9 h-9" />,
      open: onOnePhone,
    },
  ];

  return (
    <main className="tv-root min-h-dvh text-fg tv-safe-zone flex flex-col gap-6">
      <ScreenHeader title="Where are you playing?" back={{ label: 'Home', onPress: onExitHome }} />
      <div className="grid lg:grid-cols-3 gap-4 max-w-[80rem]">
        {choices.map((c, i) => (
          <button
            key={c.title}
            type="button"
            data-tv-primary={i === 0 ? '' : undefined}
            onClick={c.open}
            className="p-5 lg:p-7 rounded-2xl bg-panel text-left cursor-pointer flex lg:flex-col items-start gap-4 hover:brightness-110 transition"
          >
            <span className="shrink-0 text-accent">{c.icon}</span>
            <span className="block min-w-0">
              <span className="block text-2xl lg:text-3xl font-display leading-tight">{c.title}</span>
              <span className="block mt-1.5 text-base lg:text-xl text-soft leading-snug">{c.line}</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}
