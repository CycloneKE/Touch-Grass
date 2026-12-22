import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublicRoomState } from '../shared/types';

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
  const [playerId, setPlayerId] = useState<string | null>(() => {
    if (typeof window === 'undefined' || !roomCode) return null;
    return window.sessionStorage.getItem(`tg_player_${roomCode.toUpperCase()}`);
  });
  const [reconnectToken, setReconnectToken] = useState<string | null>(() => {
    if (typeof window === 'undefined' || !roomCode) return null;
    return window.sessionStorage.getItem(`tg_player_token_${roomCode.toUpperCase()}`);
  });
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'reconnecting'>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const sendPlayerJoin = useCallback(
    (ws: WebSocket, upperCode: string) => {
      const savedPlayerId = window.sessionStorage.getItem(`tg_player_${upperCode}`);
      const savedToken = window.sessionStorage.getItem(`tg_player_token_${upperCode}`);
      const hasSession = Boolean(savedPlayerId && savedToken);
      if (!hasSession && !playerNameRef.current) return;
      ws.send(
        JSON.stringify({
          type: 'player:join',
          roomCode: upperCode,
          playerId: hasSession ? savedPlayerId : undefined,
          reconnectToken: hasSession ? savedToken : undefined,
          name: playerNameRef.current ?? 'Guest',
          avatarId: avatarIdRef.current,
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

  useEffect(() => {
    unmountedRef.current = false;
    if (!roomCode) return;

    const upperCode = roomCode.toUpperCase();

    const connect = () => {
      if (unmountedRef.current) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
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
            setRoomState(next);
          } else if (msg.type === 'player:assigned' && typeof msg.playerId === 'string') {
            setPlayerId(msg.playerId);
            window.sessionStorage.setItem(`tg_player_${upperCode}`, msg.playerId);
            if (typeof msg.reconnectToken === 'string' && msg.reconnectToken) {
              setReconnectToken(msg.reconnectToken);
              reconnectTokenRef.current = msg.reconnectToken;
              window.sessionStorage.setItem(`tg_player_token_${upperCode}`, msg.reconnectToken);
            }
          } else if (msg.type === 'error') {
            const text = typeof msg.message === 'string' ? msg.message : 'Connection error';
            setErrorMsg(text);
            if (text.toLowerCase().includes('reconnect token')) {
              window.sessionStorage.removeItem(`tg_player_${upperCode}`);
              window.sessionStorage.removeItem(`tg_player_token_${upperCode}`);
              setPlayerId(null);
              setReconnectToken(null);
              reconnectTokenRef.current = null;
            }
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onclose = () => {
        if (unmountedRef.current) return;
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

    connect();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      const ws = wsRef.current;
      if (ws) {
        ws.onerror = null;
        ws.onclose = null;
        if (ws.readyState === WebSocket.CONNECTING) {
          ws.onopen = () => ws.close();
        } else if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      }
    };
  }, [roomCode, role, hostSecret, sendPlayerJoin]);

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
    clearError: () => setErrorMsg(null),
    sendMessage,
  };
}
