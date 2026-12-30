/** A connection from this page to the game server that mends itself. */

const CHECK_MS = 2500;

export interface LiveSocket<Out> {
  send: (msg: Out) => boolean;
  close: () => void;
}

/** A connection that keeps trying until it is closed, and tries at once when the page is looked at. */
export function openLiveSocket<In, Out>(path: string, handlers: {
  onOpen: (send: (msg: Out) => boolean) => void;
  onMessage: (msg: In) => void;
  onDown: () => void;
  /**
   * Asks the server something it always answers. A phone that was asleep, or away in another app,
   * can hold a connection that looks open and is dead, so this is sent when the page is seen again.
   */
  check?: (send: (msg: Out) => boolean) => void;
}): LiveSocket<Out> {
  let ws: WebSocket | null = null;
  let timer = 0;
  let attempt = 0;
  let closed = false;
  let heard = 0;

  const send = (msg: Out) => {
    if (ws?.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(msg));
    return true;
  };

  const connect = () => {
    window.clearTimeout(timer);
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const current = new WebSocket(`${protocol}//${window.location.host}${path}`);
    ws = current;
    current.onopen = () => {
      attempt = 0;
      handlers.onOpen(send);
    };
    current.onmessage = (event) => {
      heard += 1;
      let msg: In;
      try {
        msg = JSON.parse(event.data as string) as In;
      } catch {
        return;
      }
      if (!closed) handlers.onMessage(msg);
    };
    current.onclose = () => {
      if (closed || ws !== current) return;
      handlers.onDown();
      timer = window.setTimeout(connect, Math.min(1000 * 1.5 ** attempt, 6000));
      attempt += 1;
    };
  };

  const onVisible = () => {
    if (document.visibilityState !== 'visible') return;
    if (ws?.readyState === WebSocket.CLOSED) connect();
    else if (ws?.readyState === WebSocket.OPEN && handlers.check) {
      const checked = ws;
      const before = heard;
      handlers.check(send);
      window.setTimeout(() => {
        if (closed || ws !== checked || heard > before) return;
        handlers.onDown();
        connect();
        checked.close();
      }, CHECK_MS);
    }
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onVisible);
  connect();

  return {
    send,
    close: () => {
      closed = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
      ws?.close();
    },
  };
}

/** 32 letters and numbers nobody can guess. */
export function randomKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
