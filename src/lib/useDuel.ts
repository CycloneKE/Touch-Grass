/** This phone's end of a live duel. */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DUEL_KEY,
  type DuelCategory,
  type DuelInvite,
  type DuelState,
  type DuelToPhone,
  type DuelToServer,
} from '../shared/duel';
import { openLiveSocket, randomKey, type LiveSocket } from './liveSocket';
import { loadRecentPromptIds, useRememberShown } from './recentPrompts';

const KEY_STORE = 'tg_duel_key_v1';

/**
 * One key for this browser, so a phone keeps its place after a refresh or a trip to WhatsApp.
 * It is random, says nothing about the person, and is only ever sent to the duel.
 */
export function duelKey(): string {
  try {
    const stored = window.localStorage.getItem(KEY_STORE);
    if (stored && DUEL_KEY.test(stored)) return stored;
  } catch {
    // Storage is blocked: the key lasts until this page closes.
  }
  const key = randomKey();
  try {
    window.localStorage.setItem(KEY_STORE, key);
  } catch {
    // As above.
  }
  return key;
}

export type DuelClosed = Extract<DuelToPhone, { type: 'closed' }>['reason'];

export interface DuelMe {
  name: string;
  avatar: string;
}

export interface LiveDuel {
  /** Null until this phone has a place in a duel. */
  state: DuelState | null;
  /** Set when this phone has opened somebody's link and not joined yet. */
  invite: DuelInvite | null;
  closed: DuelClosed | null;
  /** Set while looking for a stranger: how this phone will appear to them. */
  waiting: DuelMe | null;
  connected: boolean;
  /** When the clock on screen runs out, in performance.now() time. */
  endsAt: number | null;
  /** `pair` calls an earlier friend. */
  create: (me: DuelMe, categories: DuelCategory[], length: number, pair?: string) => void;
  /** Looks for a stranger, leaving whatever this phone was playing. */
  find: (me: DuelMe) => void;
  playComputer: (me: DuelMe) => void;
  join: (me: DuelMe) => void;
  send: (msg: DuelToServer) => void;
}

/** `code` is the duel in the page's address. Without one nothing connects until create() is called. */
export function useDuel(code: string | null, onCode: (code: string | null) => void): LiveDuel {
  const [state, setState] = useState<DuelState | null>(null);
  const [invite, setInvite] = useState<DuelInvite | null>(null);
  const [closed, setClosed] = useState<DuelClosed | null>(null);
  const [waiting, setWaiting] = useState<DuelMe | null>(null);
  const [connected, setConnected] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [starting, setStarting] = useState<DuelToServer | null>(null);

  const socket = useRef<LiveSocket<DuelToServer> | null>(null);
  const key = useRef<string | null>(null);
  key.current ??= duelKey();
  const codeRef = useRef(code);
  codeRef.current = code;
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  const active = code !== null || starting !== null;
  useEffect(() => {
    if (!active) return;
    const hello = (send: (msg: DuelToServer) => boolean) => {
      if (codeRef.current) send({ type: 'hello', code: codeRef.current, key: key.current! });
      else if (starting) send(starting);
    };
    const current = openLiveSocket<DuelToPhone, DuelToServer>('/ws/duel', {
      onOpen: hello,
      check: hello,
      onDown: () => setConnected(false),
      onMessage: (msg) => {
        setConnected(true);
        if (msg.type === 'state') {
          setInvite(null);
          setWaiting(null);
          setState(msg.state);
          setEndsAt(msg.state.msLeft === null ? null : performance.now() + msg.state.msLeft);
          if (codeRef.current !== msg.state.code) {
            codeRef.current = msg.state.code;
            onCodeRef.current(msg.state.code);
          }
        } else if (msg.type === 'waiting') {
          if (starting?.type === 'find') setWaiting({ name: starting.name, avatar: starting.avatar });
        } else if (msg.type === 'invite') {
          setState(null);
          setInvite(msg.invite);
        } else if (msg.type === 'closed') {
          // Trying again by itself would only be refused again.
          current.close();
          setClosed(msg.reason);
        }
      },
    });
    socket.current = current;
    return () => {
      current.close();
      socket.current = null;
    };
  }, [active, starting]);

  // Shown means used, on this phone and in every other game played on it.
  useRememberShown(state?.question?.id);

  const send = useCallback((msg: DuelToServer) => {
    socket.current?.send(msg);
  }, []);
  // Nobody should be matched with a phone that is in a pocket. It looks again when the page is back.
  useEffect(() => {
    if (!waiting) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') socket.current?.send({ type: 'leave' });
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [waiting]);

  /** Leaves the old connection, and the seat that went with it, for a new one that opens with `msg`. */
  const restart = (msg: DuelToServer) => {
    setClosed(null);
    setState(null);
    setWaiting(null);
    codeRef.current = null;
    onCode(null);
    setStarting(msg);
  };
  const seat = (me: DuelMe) => ({ key: key.current!, ...me, recent: loadRecentPromptIds() });

  return {
    state,
    invite,
    closed,
    waiting,
    connected,
    endsAt,
    create: (me, categories, length, pair) => {
      setClosed(null);
      setStarting({ type: 'create', ...seat(me), categories, length, ...(pair && { pair }) });
    },
    find: (me) => restart({ type: 'find', ...seat(me) }),
    playComputer: (me) => restart({ type: 'computer', ...seat(me) }),
    join: (me) => {
      if (code) send({ type: 'join', code, ...seat(me) });
    },
    send,
  };
}
