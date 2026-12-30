import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublicRoomState } from '../shared/types';
import { LEFT_ROOM_CLOSE_CODE, SEAT_MOVED_CLOSE_CODE, type NameMatch } from '../shared/playerNames';
import { loadRecentPromptIds } from './recentPrompts';
import { clearSeat, loadSeat, saveSeat } from './roomSeat';
import { deliveryStatus, type DeliveryStatus, type SentAnswer } from './answerDelivery';
import { SILENT_TOO_LONG_MS } from '../shared/connection';

/** Away longer than this, a phone may hold a connection that only looks open. */
const STALE_AFTER_HIDDEN_MS = 5_000;
/** A connection attempt that takes longer than this is given up and tried again. */
const CONNECT_TIMEOUT_MS = 10_000;
/** How long to wait for the game to say it has an answer before trying a new connection. */
const ANSWER_WAIT_MS = 4_000;

interface UseRoomSocketOptions {
  roomCode: string;
  role: 'host' | 'player';
  hostSecret?: string;
  playerName?: string;
  avatarId?: string;
  autoJoin?: boolean;
}

export function useRoomSocket(options: UseRoomSocketOptions) {
  const { roomCode, role, hostSecret, playerName, avatarId, autoJoin = true } = options;
  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const stepRef = useRef('');
  const wasInRoomRef = useRef(false);
  const [playerId, setPlayerId] = useState<string | null>(() => {
    if (role !== 'player' || !roomCode) return null;
    return loadSeat(roomCode)?.playerId ?? null;
  });
  const [reconnectToken, setReconnectToken] = useState<string | null>(() => {
    if (role !== 'player' || !roomCode) return null;
    return loadSeat(roomCode)?.token ?? null;
  });
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'reconnecting' | 'moved' | 'ended'>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  /** Somebody in the room already has the name this player asked for. */
  const [nameMatch, setNameMatch] = useState<NameMatch | null>(null);
  /** Set when the player has said the dropped player of that name is them. */
  const claimSeatRef = useRef(false);
  const reopenRef = useRef<(leaving?: boolean) => void>(() => {});
  /** The last answer from this phone, and whether the game has it. */
  const [delivery, setDelivery] = useState<{ promptId: string; kind: SentAnswer['kind']; status: DeliveryStatus } | null>(null);
  const sentRef = useRef<SentAnswer | null>(null);
  const answerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountedRef = useRef(false);
  const reconnectTokenRef = useRef<string | null>(reconnectToken);
  reconnectTokenRef.current = reconnectToken;

  // Join details live in refs so that typing a nickname, picking an avatar, or
  // flipping autoJoin never tears down and re-opens the socket. Re-opening the
  // socket mid-join is what used to create a second (ghost) player.
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const avatarIdRef = useRef(avatarId);
  avatarIdRef.current = avatarId;
  const autoJoinRef = useRef(autoJoin);
  autoJoinRef.current = autoJoin;

  // A player who made the room on this phone proves it when joining, and so gets the controls.
  const hostSecretRef = useRef(hostSecret);
  hostSecretRef.current = hostSecret;

  const sendPlayerJoin = useCallback(
    (ws: WebSocket, upperCode: string) => {
      const seat = loadSeat(upperCode);
      if (!seat && !playerNameRef.current) return;
      setErrorMsg(null);
      setNameMatch(null);
      ws.send(
        JSON.stringify({
          type: 'player:join',
          roomCode: upperCode,
          playerId: seat?.playerId,
          reconnectToken: seat?.token,
          claimSeat: claimSeatRef.current || undefined,
          name: playerNameRef.current ?? 'Guest',
          avatarId: avatarIdRef.current,
          hostSecret: hostSecretRef.current || undefined,
        })
      );
    },
    []
  );

  const sendMessage = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      const enriched: Record<string, unknown> = {
        ...payload,
        roomCode: roomCode.toUpperCase(),
      };
      if (role === 'player' && reconnectTokenRef.current && !enriched.reconnectToken) {
        enriched.reconnectToken = reconnectTokenRef.current;
      }
      ws.send(JSON.stringify(enriched));
      return true;
    }
    return false;
  }, [roomCode, role]);

  /** Stops waiting for an answer to arrive. */
  const settleAnswer = useCallback((status: DeliveryStatus | null) => {
    const sent = sentRef.current;
    if (!sent) return;
    sentRef.current = null;
    if (answerTimerRef.current) clearTimeout(answerTimerRef.current);
    setDelivery(status && { promptId: sent.promptId, kind: sent.kind, status });
  }, []);

  /**
   * Sends an answer and keeps it until the game says it has it. If the connection has dropped, or
   * only looks open, a new one is made and the answer goes again.
   */
  const submitAnswer = useCallback((sent: SentAnswer) => {
    sentRef.current = { ...sent, payload: { ...sent.payload, promptId: sent.promptId } };
    setDelivery({ promptId: sent.promptId, kind: sent.kind, status: 'sending' });
    // While a connection is being made, the answer goes as soon as this phone has its seat back.
    if (!sendMessage(sentRef.current.payload) && wsRef.current?.readyState !== WebSocket.CONNECTING) reopenRef.current();

    if (answerTimerRef.current) clearTimeout(answerTimerRef.current);
    const waitFor = (ms: number) => {
      answerTimerRef.current = setTimeout(() => {
        if (!sentRef.current) return;
        if (wsRef.current?.readyState === WebSocket.OPEN) reopenRef.current();
        waitFor(ms * 2);
      }, ms);
    };
    waitFor(ANSWER_WAIT_MS);
  }, [sendMessage]);

  useEffect(() => {
    unmountedRef.current = false;
    if (!roomCode) return;

    const upperCode = roomCode.toUpperCase();
    let lastHeard = Date.now();
    let lastOpened = 0;
    let moved = false;
    let ended = false;

    const connect = () => {
      if (unmountedRef.current) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      lastOpened = Date.now();
      let seated = false;
      const giveUp = setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) ws.close();
      }, CONNECT_TIMEOUT_MS);

      ws.onopen = () => {
        clearTimeout(giveUp);
        lastHeard = Date.now();
        reconnectAttemptRef.current = 0;
        setConnectionStatus('connected');
        setErrorMsg(null);

        if (role === 'host' && hostSecret) {
          ws.send(
            JSON.stringify({
              type: 'host:attach',
              roomCode: upperCode,
              hostSecret,
            })
          );
        } else if (role === 'player' && autoJoinRef.current) {
          sendPlayerJoin(ws, upperCode);
        }
      };

      ws.onmessage = (event) => {
        lastHeard = Date.now();
        try {
          const msg = JSON.parse(event.data as string);
          if (msg.type === 'room:state') {
            const next = msg.state as PublicRoomState;
            // A message about one step means nothing on the next one
            const step = `${next.phase}:${next.roundIndex}`;
            if (stepRef.current !== step) {
              stepRef.current = step;
              setErrorMsg(null);
            }
            wasInRoomRef.current = true;
            setRoomState(next);
            const sent = sentRef.current;
            if (sent) {
              const status = deliveryStatus(sent, next);
              if (status !== 'sending') settleAnswer(status);
              else if (seated) sendMessage(sent.payload);
            }
            seated = false;
          } else if (msg.type === 'player:assigned' && typeof msg.playerId === 'string') {
            setPlayerId(msg.playerId);
            // The state that follows shows whether an answer still has to be sent on this connection.
            seated = true;
            claimSeatRef.current = false;
            if (typeof msg.reconnectToken === 'string' && msg.reconnectToken) {
              setReconnectToken(msg.reconnectToken);
              reconnectTokenRef.current = msg.reconnectToken;
              saveSeat(upperCode, { playerId: msg.playerId, token: msg.reconnectToken });
            }
            // So the next game skips what this phone has shown before, whoever is hosting.
            const recentIds = loadRecentPromptIds();
            if (recentIds.length > 0) ws.send(JSON.stringify({ type: 'player:remember', roomCode: upperCode, recentIds }));
          } else if (msg.roomGone && (role === 'host' || wasInRoomRef.current)) {
            // The server restarted or cleared the room away. It never comes back, so stop trying.
            // A phone that was never in it has mistyped the code, and is told so before joining.
            ended = true;
            settleAnswer(null);
            clearSeat(upperCode);
            setConnectionStatus('ended');
            ws.close();
          } else if (msg.type === 'error') {
            const text = typeof msg.message === 'string' ? msg.message : 'Connection error';
            setErrorMsg(text);
            // The game turned the answer down, so the player gets to choose again.
            settleAnswer(null);
            if (msg.nameMatch) {
              claimSeatRef.current = false;
              setNameMatch(msg.nameMatch as NameMatch);
            }
            if (text.toLowerCase().includes('reconnect token')) {
              clearSeat(upperCode);
              setPlayerId(null);
              setReconnectToken(null);
              reconnectTokenRef.current = null;
            }
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onclose = (event) => {
        clearTimeout(giveUp);
        if (unmountedRef.current || ended) return;
        if (event.code === SEAT_MOVED_CLOSE_CODE) {
          // Taking the seat straight back would make the two pages fight over it.
          moved = true;
          setConnectionStatus('moved');
          return;
        }
        setConnectionStatus('reconnecting');
        const delay = Math.min(1000 * Math.pow(1.5, reconnectAttemptRef.current), 6000);
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };
    };

    const reopen = (leaving = false) => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      const old = wsRef.current;
      if (old) {
        old.onopen = old.onmessage = old.onerror = old.onclose = null;
        if (leaving) old.close(LEFT_ROOM_CLOSE_CODE);
        else old.close();
      }
      moved = false;
      lastHeard = Date.now();
      reconnectAttemptRef.current = 0;
      setConnectionStatus('reconnecting');
      connect();
    };
    reopenRef.current = reopen;

    // A phone coming back from a lock screen or another app: rejoin now, rather than
    // wait for a timer or for the phone to notice that its old connection is dead.
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      const wasAway = hiddenAt > 0 && Date.now() - hiddenAt > STALE_AFTER_HIDDEN_MS;
      hiddenAt = 0;
      const state = wsRef.current?.readyState;
      const justOpened = Date.now() - lastOpened < 1000;
      if (!moved && !ended && (state === WebSocket.CLOSED || state === WebSocket.CLOSING || (wasAway && !justOpened))) reopen();
    };
    if (role === 'player') document.addEventListener('visibilitychange', onVisibility);

    // The network is back: do not sit out the wait before the next try.
    const onOnline = () => {
      if (!moved && !ended && wsRef.current?.readyState !== WebSocket.OPEN) reopen();
    };
    window.addEventListener('online', onOnline);

    // A connection can die without either end being told. The server's heartbeat gives it away.
    const heartbeatCheck = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN && Date.now() - lastHeard > SILENT_TOO_LONG_MS) reopen();
    }, 4_000);

    connect();

    return () => {
      unmountedRef.current = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      clearInterval(heartbeatCheck);
      if (answerTimerRef.current) clearTimeout(answerTimerRef.current);
      sentRef.current = null;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      const ws = wsRef.current;
      if (ws) {
        ws.onerror = null;
        ws.onclose = null;
        if (ws.readyState === WebSocket.CONNECTING) {
          ws.onopen = () => ws.close(LEFT_ROOM_CLOSE_CODE);
        } else if (ws.readyState === WebSocket.OPEN) {
          ws.close(LEFT_ROOM_CLOSE_CODE);
        }
      }
    };
  }, [roomCode, role, hostSecret, sendPlayerJoin, sendMessage, settleAnswer]);

  // The player pressed "Enter Room" (autoJoin flipped to true). If the socket is
  // already open, join on it now; if it is still connecting, onopen will join.
  useEffect(() => {
    if (role !== 'player' || !autoJoin || !roomCode) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      sendPlayerJoin(ws, roomCode.toUpperCase());
    }
  }, [autoJoin, role, roomCode, sendPlayerJoin]);

  return {
    roomState,
    playerId,
    connectionStatus,
    errorMsg,
    nameMatch,
    clearError: () => {
      setErrorMsg(null);
      setNameMatch(null);
    },
    /** The next join takes over the dropped player of the same name. */
    claimSeatOnJoin: () => {
      claimSeatRef.current = true;
    },
    /** Use the game on this page again after it was opened on another one. */
    resumeHere: () => reopenRef.current(),
    /** Forget who this phone was, so that somebody else can join on it. */
    leaveSeat: () => {
      clearSeat(roomCode);
      setPlayerId(null);
      setReconnectToken(null);
      reconnectTokenRef.current = null;
      autoJoinRef.current = false;
      reopenRef.current(true);
    },
    sendMessage,
    submitAnswer,
    delivery,
  };
}
