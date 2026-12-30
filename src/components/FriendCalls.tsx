import { useEffect } from 'react';
import type { FriendCall } from '../lib/duelFriends';
import { soundFx } from '../lib/soundFx';
import { AvatarMark } from './AvatarMark';

/** Earlier duel friends who are waiting for this phone right now. */
export function FriendCalls({
  calls,
  onJoin,
  swahili = false,
}: {
  calls: FriendCall[];
  onJoin: (code: string) => void;
  swahili?: boolean;
}) {
  const codes = calls.map((c) => c.code).join();
  useEffect(() => {
    if (codes) soundFx.playJoin();
  }, [codes]);

  return (
    <div role="status" className="space-y-3 empty:hidden">
      {calls.map((c) => (
        <div key={c.code} className="p-4 rounded-2xl bg-pick ring-3 ring-gold flex items-center gap-3">
          <AvatarMark avatarId={c.avatar} size={48} />
          <p className="flex-1 min-w-0 text-lg font-bold leading-snug">
            {swahili ? `${c.name} anakusubiri mpambane` : `${c.name} is waiting to duel you`}
          </p>
          <button
            type="button"
            onClick={() => onJoin(c.code)}
            className="min-h-[48px] px-5 rounded-xl bg-gold text-ink font-bold hover:bg-gold-hi cursor-pointer"
          >
            {swahili ? 'Ingia' : 'Join'}
          </button>
        </div>
      ))}
    </div>
  );
}
