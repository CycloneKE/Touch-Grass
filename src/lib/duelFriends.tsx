/** Friends this phone has played a duel with, who of them is here now, and who is calling. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DUEL_KEY, DUEL_NAME_MAX, MAX_DUEL_FRIENDS, type DuelToPhone, type DuelToServer } from '../shared/duel';
import { openLiveSocket, type LiveSocket } from './liveSocket';
import { duelKey } from './useDuel';

const STORE = 'tg_duel_friends_v1';
const HIDDEN_STORE = 'tg_duel_hidden_v1';

export interface DuelFriend {
  pair: string;
  name: string;
  avatar: string;
}

export interface FriendCall extends DuelFriend {
  code: string;
}

/** The latest one played comes first. The list is kept on this phone only. */
function load(): DuelFriend[] {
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

function store(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage is blocked: this phone cannot remember.
  }
}

function save(friends: DuelFriend[]): DuelFriend[] {
  store(STORE, JSON.stringify(friends));
  return friends;
}

function loadHidden(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_STORE) === '1';
  } catch {
    return false;
  }
}

interface DuelFriends {
  friends: DuelFriend[];
  /** Ids of the friends who have the game open and are free to play. */
  here: ReadonlySet<string>;
  calls: FriendCall[];
  remember: (friend: DuelFriend) => void;
  forget: (pair: string) => void;
  decline: (pair: string) => void;
  /** This phone does not show its friends that it is here, and does not see them either. */
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
  setBusy: (busy: boolean) => void;
}

const Context = createContext<DuelFriends | null>(null);
const NOBODY: ReadonlySet<string> = new Set();

export function useDuelFriends(): DuelFriends {
  return useContext(Context)!;
}

/** While `busy`, this phone is not shown as free and gets no calls. */
export function useBusyInDuel(busy: boolean): void {
  const { setBusy } = useDuelFriends();
  useEffect(() => {
    setBusy(busy);
    return () => setBusy(false);
  }, [busy, setBusy]);
}

/** `free`: the page on screen is one that a call may interrupt. */
export function DuelFriendsProvider({ free, children }: { free: boolean; children: ReactNode }) {
  const [friends, setFriends] = useState(load);
  const [hidden, setHiddenState] = useState(loadHidden);
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [here, setHere] = useState(NOBODY);
  const socket = useRef<LiveSocket<DuelToServer> | null>(null);
  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;
  // In a fixed order, so that playing somebody again does not open a new connection.
  const pairs = useMemo(() => friends.map((f) => f.pair).sort().join(), [friends]);
  const watching = free && !busy && pairs !== '';

  const watch = useCallback((send: (msg: DuelToServer) => boolean) => {
    // Nobody should be invited who has put the phone away.
    const quiet = hiddenRef.current || document.visibilityState === 'hidden';
    send({ type: 'watch', key: duelKey(), pairs: pairs.split(','), quiet });
  }, [pairs]);

  useEffect(() => {
    if (!watching) return;
    const clear = () => {
      setCodes({});
      setHere(NOBODY);
    };
    const current = openLiveSocket<DuelToPhone, DuelToServer>('/ws/duel', {
      onOpen: watch,
      check: watch,
      onDown: clear,
      onMessage: (msg) => {
        if (msg.type !== 'friends') return;
        setCodes(Object.fromEntries(msg.calls.map((c) => [c.pair, c.code])));
        setHere(new Set(msg.here));
      },
    });
    socket.current = current;
    const onHide = () => {
      if (document.visibilityState === 'hidden') watch(current.send);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      current.close();
      socket.current = null;
      clear();
    };
  }, [watching, watch]);

  useEffect(() => {
    if (socket.current) watch(socket.current.send);
  }, [hidden, watch]);

  const remember = useCallback((friend: DuelFriend) => {
    setFriends(save([friend, ...load().filter((f) => f.pair !== friend.pair)].slice(0, MAX_DUEL_FRIENDS)));
  }, []);
  const forget = useCallback((pair: string) => {
    setFriends(save(load().filter((f) => f.pair !== pair)));
  }, []);
  const decline = useCallback((pair: string) => {
    socket.current?.send({ type: 'decline', pair });
  }, []);
  const setHidden = useCallback((next: boolean) => {
    store(HIDDEN_STORE, next ? '1' : '0');
    setHiddenState(next);
  }, []);

  const value = useMemo<DuelFriends>(() => ({
    friends,
    here,
    calls: friends.flatMap((f) => (codes[f.pair] ? [{ ...f, code: codes[f.pair] }] : [])),
    remember, forget, decline, hidden, setHidden, setBusy,
  }), [friends, here, codes, remember, forget, decline, hidden, setHidden]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
