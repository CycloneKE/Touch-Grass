import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../lib/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 px-4 py-3 rounded-xl bg-[#201d1a] border border-[#e09f3e]/50 shadow-xl flex items-center gap-3 text-xs text-[#f6f2ea]"
    >
      <WifiOff className="w-4 h-4 text-[#e09f3e] shrink-0" />
      <span>Offline mode active. Pass &amp; Play works without internet.</span>
    </div>
  );
}
