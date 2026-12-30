import { useEffect } from 'react';
import { useDuelFriends } from '../lib/duelFriends';
import { soundFx } from '../lib/soundFx';
import { AvatarMark } from './AvatarMark';

/** Earlier duel friends who are inviting this phone right now. Lies over whatever page is open. */
export function FriendCalls({ onJoin }: { onJoin: (code: string) => void }) {
  const { calls, decline } = useDuelFriends();
  const codes = calls.map((c) => c.code).join();
  useEffect(() => {
    if (!codes) return;
    soundFx.playJoin();
    navigator.vibrate?.([60, 60, 60]);
  }, [codes]);

  return (
    <div role="status" className="fixed z-50 top-2 inset-x-2 mx-auto max-w-lg space-y-2 empty:hidden">
      {calls.map((c) => (
        <div key={c.code} className="p-4 rounded-2xl bg-ground ring-3 ring-gold shadow-2xl space-y-3">
          <div className="flex items-center gap-3">
            <AvatarMark avatarId={c.avatar} size={48} />
            <p className="flex-1 min-w-0 text-lg font-bold leading-snug">{c.name} invites you to a duel</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => decline(c.pair)}
              className="min-h-[48px] px-4 rounded-xl bg-raised text-fg font-bold cursor-pointer"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => onJoin(c.code)}
              className="min-h-[48px] px-4 rounded-xl bg-gold text-ink font-bold hover:bg-gold-hi cursor-pointer"
            >
              Play
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
