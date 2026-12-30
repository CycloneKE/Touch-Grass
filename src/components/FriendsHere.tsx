import { useDuelFriends, type DuelFriend } from '../lib/duelFriends';
import { AvatarMark } from './AvatarMark';

/** On the home page: earlier duel friends who have the game open now. Empty when there are none. */
export function FriendsHere({ onInvite }: { onInvite: (friend: DuelFriend) => void }) {
  const { friends, here } = useDuelFriends();
  const free = friends.filter((f) => here.has(f.pair));
  if (free.length === 0) return null;
  return (
    <section aria-labelledby="friends-here" className="p-4 rounded-2xl bg-panel space-y-3">
      <h2 id="friends-here" className="text-lg font-bold flex items-center gap-2">
        <span className="w-3 h-3 rounded-full bg-good" />
        Friends here now
      </h2>
      <ul className="space-y-2">
        {free.map((f) => (
          <li key={f.pair} className="flex items-center gap-3">
            <AvatarMark avatarId={f.avatar} size={44} />
            <span className="flex-1 min-w-0 truncate text-lg font-bold">{f.name}</span>
            <button
              type="button"
              onClick={() => onInvite(f)}
              aria-label={`Invite ${f.name} to a duel`}
              className="min-h-[48px] px-5 rounded-xl bg-gold text-ink font-bold hover:bg-gold-hi cursor-pointer"
            >
              Invite
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
