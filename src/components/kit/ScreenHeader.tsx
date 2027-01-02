import type { ReactNode } from 'react';
import { ArrowLeft } from '../icons';

interface ScreenHeaderProps {
  title: ReactNode;
  line?: ReactNode;
  back?: { label: string; onPress: () => void };
  /** Beside the title on a wide screen, under it on a phone. */
  aside?: ReactNode;
  className?: string;
}

/** The band that opens a padded screen: way back, what this screen is for, and where you are. */
export function ScreenHeader({ title, line, back, aside, className = '' }: ScreenHeaderProps) {
  return (
    <header className={`screen-head screen-head-padded flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 ${className}`}>
      <div className="flex items-center gap-4 min-w-0">
        {back && (
          <button
            type="button"
            onClick={back.onPress}
            className="min-h-[3rem] px-4 rounded-full bg-ground/35 text-lg font-bold flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            {back.label}
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-[2.2rem] font-display leading-tight break-words">{title}</h1>
          {line && <p className="text-base sm:text-lg text-soft leading-snug">{line}</p>}
        </div>
      </div>
      {aside}
    </header>
  );
}
