/** The link between the screen showing a QR code and the phone the questions are written on. */
import { useCallback, useEffect, useRef } from 'react';
import { normalizeOwnCategory, type OwnCategory } from '../shared/ownQuestions';

const NO_CONNECTION = 'Could not reach the game server. Check the connection and try again.';
const POLL_MS = 2000;

export interface OwnLinkState {
  version: number;
  category: OwnCategory | null;
}

export function newOwnLinkId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function ownLinkUrl(id: string): string {
  return `${window.location.origin}/write/${id}`;
}

async function request(id: string, init?: RequestInit): Promise<OwnLinkState> {
  let data: { version?: unknown; category?: unknown; error?: unknown };
  let ok: boolean;
  try {
    const res = await fetch(`/api/own-questions/${id}`, init);
    data = await res.json();
    ok = res.ok;
  } catch {
    throw new Error(NO_CONNECTION);
  }
  if (!ok) throw new Error(typeof data.error === 'string' ? data.error : NO_CONNECTION);
  return { version: Number(data.version) || 0, category: normalizeOwnCategory(data.category) };
}

export const readOwnLink = (id: string) => request(id);

export const sendOwnLink = (id: string, category: OwnCategory | null) =>
  request(id, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category }),
  });

/**
 * Keeps this screen up to date with what the phone sends, while `id` is set. Returns a function
 * that passes a change made on this screen on to the phone's link.
 */
export function useOwnLink(id: string | null, onReceive: (category: OwnCategory | null) => void) {
  const seen = useRef(0);
  const sending = useRef(0);
  const receive = useRef(onReceive);
  receive.current = onReceive;

  useEffect(() => {
    if (!id) return;
    seen.current = 0;
    let active = true;
    const timer = window.setInterval(async () => {
      if (sending.current > 0) return;
      try {
        const state = await readOwnLink(id);
        // A change made here while the answer was on its way is newer than the answer.
        if (!active || sending.current > 0 || state.version <= seen.current) return;
        seen.current = state.version;
        receive.current(state.category);
      } catch {
        // No connection for a moment: the next check catches up.
      }
    }, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [id]);

  return useCallback(async (linkId: string, category: OwnCategory | null) => {
    sending.current += 1;
    try {
      seen.current = Math.max(seen.current, (await sendOwnLink(linkId, category)).version);
    } catch {
      // The questions are still on this screen, which is the one that starts the game.
    } finally {
      sending.current -= 1;
    }
  }, []);
}
