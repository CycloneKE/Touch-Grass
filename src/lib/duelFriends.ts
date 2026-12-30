/** Friends this phone has played a duel with, so that it can call them again. Kept on this phone only. */
import { useCallback, useEffect, useState } from 'react';
import { DUEL_KEY, DUEL_NAME_MAX, MAX_DUEL_FRIENDS, type DuelToPhone, type DuelToServer } from '../shared/duel';
import { openLiveSocket } from './liveSocket';
import { duelKey } from './useDuel';

const STORE = 'tg_duel_friends_v1';

export interface DuelFriend {
  pair: string;
  name: string;
  avatar: string;
}

/** The latest one played comes first. */
export function loadDuelFriends(): DuelFriend[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORE) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((f) => f && DUEL_KEY.test(f.pair) && typeof f.name === 'string' && typeof f.avatar === 'string')
      .slice(0, MAX_DUEL_FRIENDS)
      .map((f) => ({ pair: f.pair, name: f.name.slice(0, DUEL_NAME_MAX), avatar: f.avatar }));
  } catch {
    return [];
  }
}

function save(friends: DuelFriend[]): DuelFriend[] {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(friends));
  } catch {
    // Storage is blocked: this phone cannot remember friends.
  }
  return friends;
}

export function rememberDuelFriend(friend: DuelFriend): void {
  save([friend, ...loadDuelFriends().filter((f) => f.pair !== friend.pair)].slice(0, MAX_DUEL_FRIENDS));
}

export interface FriendCall extends DuelFriend {
  code: string;
}

/** The friends on this phone, and which of them are waiting for it in a duel right now. */
export function useDuelFriends() {
  const [friends, setFriends] = useState(loadDuelFriends);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const pairs = friends.map((f) => f.pair).join();

  useEffect(() => {
    if (!pairs) return;
    const watch = (send: (msg: DuelToServer) => boolean) => {
      send({ type: 'watch', key: duelKey(), pairs: pairs.split(',') });
    };
    const socket = openLiveSocket<DuelToPhone, DuelToServer>('/ws/duel', {
      onOpen: watch,
      check: watch,
      onDown: () => setCodes({}),
      onMessage: (msg) => {
        if (msg.type === 'calls') setCodes(Object.fromEntries(msg.calls.map((c) => [c.pair, c.code])));
      },
    });
    return () => socket.close();
  }, [pairs]);

  const forget = useCallback((pair: string) => {
    setFriends(save(loadDuelFriends().filter((f) => f.pair !== pair)));
  }, []);

  const calls: FriendCall[] = friends.flatMap((f) => (codes[f.pair] ? [{ ...f, code: codes[f.pair] }] : []));
  return { friends, calls, forget };
}
