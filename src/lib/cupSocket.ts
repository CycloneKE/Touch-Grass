/** Both ends of the pub cup's moderator link: the TV that runs the cup, and the phone. */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CUP_LINK_ID,
  type CupCommand,
  type CupPairRequest,
  type CupPhoneMessage,
  type CupSnapshot,
  type CupToPhone,
  type CupToTv,
  type CupTvMessage,
} from '../shared/cupLink';
import { openLiveSocket, randomKey, type LiveSocket } from './liveSocket';

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage is full or blocked: the link still works until this page closes.
  }
}

// ---- TV ---------------------------------------------------------------------

const TV_KEY = 'tg_cup_link_v1';

interface TvLink {
  linkId: string;
  tvKey: string;
  phoneKey?: string;
}

const newTvLink = (): TvLink => ({ linkId: randomKey(), tvKey: randomKey() });

function loadTvLink(): TvLink {
  try {
    const link = JSON.parse(readStored(TV_KEY) ?? 'null') as TvLink | null;
    if (link && [link.linkId, link.tvKey, link.phoneKey].every((k) => CUP_LINK_ID.test(k ?? ''))) {
      return link;
    }
  } catch {
    // Fall through to a new link.
  }
  return newTvLink();
}

export interface CupTvLink {
  url: string;
  connected: boolean;
  /** A phone has been accepted, whether or not it is reachable now. */
  paired: boolean;
  phoneOnline: boolean;
  requests: CupPairRequest[];
  accept: (requestId: string) => void;
  /** Cancels the current code and phone, and makes a new code. */
  reset: () => void;
}

/**
 * The TV's end. It only connects while `asking` for a phone or once one is paired, so a cup run
 * with the remote alone never needs the internet.
 */
export function useCupTv(
  asking: boolean,
  snapshot: CupSnapshot,
  onCommand: (command: CupCommand) => void
): CupTvLink {
  const [link, setLink] = useState<TvLink>(loadTvLink);
  const [connected, setConnected] = useState(false);
  const [phoneOnline, setPhoneOnline] = useState(false);
  const [requests, setRequests] = useState<CupPairRequest[]>([]);
  const [replaced, setReplaced] = useState(false);
  const socket = useRef<LiveSocket<CupTvMessage> | null>(null);
  const linkRef = useRef(link);
  linkRef.current = link;
  const commandRef = useRef(onCommand);
  commandRef.current = onCommand;

  const payload = JSON.stringify(snapshot);
  const payloadRef = useRef(payload);
  payloadRef.current = payload;
  const sendSnapshot = useCallback((to: LiveSocket<CupTvMessage>) => {
    to.send({ type: 'tv:snapshot', snapshot: JSON.parse(payloadRef.current) as CupSnapshot });
  }, []);

  const paired = Boolean(link.phoneKey);
  const active = asking || (paired && !replaced);

  useEffect(() => {
    writeStored(TV_KEY, link.phoneKey ? JSON.stringify(link) : null);
  }, [link]);

  useEffect(() => {
    if (!active) return;
    setReplaced(false);
    const down = () => {
      setConnected(false);
      setPhoneOnline(false);
      setRequests([]);
    };
    const current = openLiveSocket<CupToTv, CupTvMessage>('/ws/cup', {
      onOpen: (send) => send({ type: 'tv:open', ...linkRef.current }),
      onDown: down,
      onMessage: (msg) => {
        if (msg.type === 'link') {
          setConnected(true);
          setPhoneOnline(msg.phoneOnline);
          setRequests(msg.requests);
          // Also covers a phone that came back before the server noticed it had gone.
          if (msg.phoneOnline) sendSnapshot(current);
        } else if (msg.type === 'paired') {
          setLink((prev) => ({ ...prev, phoneKey: msg.phoneKey }));
        } else if (msg.type === 'command') {
          commandRef.current(msg.command);
        } else if (msg.type === 'refused') {
          setLink(newTvLink());
        } else if (msg.type === 'replaced') {
          current.close();
          down();
          setReplaced(true);
        }
      },
    });
    socket.current = current;
    return () => {
      current.close();
      socket.current = null;
      down();
    };
  }, [active, link.linkId, sendSnapshot]);

  useEffect(() => {
    if (phoneOnline && socket.current) sendSnapshot(socket.current);
  }, [payload, phoneOnline, sendSnapshot]);

  const accept = useCallback((requestId: string) => {
    socket.current?.send({ type: 'tv:accept', requestId });
  }, []);

  const reset = useCallback(() => {
    socket.current?.send({ type: 'tv:end' });
    setLink(newTvLink());
  }, []);

  return {
    url: `${window.location.origin}/moderate/${link.linkId}`,
    connected,
    paired,
    phoneOnline,
    requests,
    accept,
    reset,
  };
}

// ---- Phone ------------------------------------------------------------------

const RETRY_MS = 3000;
const phoneStoreKey = (linkId: string) => `tg_cup_phone_${linkId}`;

export type CupPhoneState =
  | { step: 'connecting' }
  | { step: 'number'; number: string }
  | { step: 'waiting' }
  | { step: 'connected'; tvOnline: boolean }
  | { step: 'refused'; reason: 'taken' | 'busy' | 'ended' }
  | { step: 'replaced' };

export function useCupPhone(linkId: string) {
  const [state, setState] = useState<CupPhoneState>({ step: 'connecting' });
  const [snapshot, setSnapshot] = useState<CupSnapshot | null>(null);
  const socket = useRef<LiveSocket<CupPhoneMessage> | null>(null);

  useEffect(() => {
    let retry = 0;
    const storeKey = phoneStoreKey(linkId);
    const hello = (send: (msg: CupPhoneMessage) => boolean) =>
      send({ type: 'phone:hello', linkId, phoneKey: readStored(storeKey) ?? undefined });
    const current = openLiveSocket<CupToPhone, CupPhoneMessage>('/ws/cup', {
      onOpen: hello,
      onDown: () => {
        window.clearTimeout(retry);
        setState({ step: 'connecting' });
      },
      onMessage: (msg) => {
        if (msg.type === 'snapshot') setSnapshot(msg.snapshot);
        else if (msg.type === 'paired') writeStored(storeKey, msg.phoneKey);
        else if (msg.type === 'number') setState({ step: 'number', number: msg.number });
        else if (msg.type === 'connected') setState({ step: 'connected', tvOnline: msg.tvOnline });
        else if (msg.type === 'waiting') {
          setState({ step: 'waiting' });
          window.clearTimeout(retry);
          retry = window.setTimeout(() => hello(current.send), RETRY_MS);
        } else if (msg.type === 'refused' || msg.type === 'replaced') {
          // Stop here: trying again by itself would only be refused again.
          current.close();
          if (msg.type === 'refused') {
            if (msg.reason === 'ended') writeStored(storeKey, null);
            setState({ step: 'refused', reason: msg.reason });
          } else setState({ step: 'replaced' });
        }
      },
    });
    socket.current = current;
    return () => {
      window.clearTimeout(retry);
      current.close();
      socket.current = null;
    };
  }, [linkId]);

  const send = useCallback(
    (command: CupCommand) => socket.current?.send({ type: 'phone:command', command }) ?? false,
    []
  );

  return { state, snapshot, send };
}
