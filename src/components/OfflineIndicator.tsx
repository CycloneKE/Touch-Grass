import { useEffect, useState } from 'react';
import { WifiOff, X } from './icons';
import { isRunningInstalled } from '../lib/usePWAInstall';
import { useOnlineStatus } from '../lib/useOnlineStatus';

/** A strip at the top of the page, not a floating box, so it never covers a button. */
export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (isOnline) setClosed(false);
  }, [isOnline]);

  if (isOnline || closed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pl-4 pr-2 py-1 bg-raised flex items-center gap-3 text-sm text-fg"
    >
      <WifiOff className="w-5 h-5 text-accent shrink-0" />
      <span className="flex-1">
        {isRunningInstalled()
          ? 'No internet. You can still play the daily quiz, Guess the Reference, a duel or Pass one phone.'
          : 'No internet. You can still play the daily quiz, a duel or Pass one phone, but some pictures will be missing.'}
      </span>
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label="Close this message"
        className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-lg text-muted hover:text-fg"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
