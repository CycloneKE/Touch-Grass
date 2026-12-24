/**
 * Small helpers for talking to the game server about rooms.
 *
 * A real answer from the server is always JSON. If the address returns a web page
 * instead (for example the site is hosting only static files and no game server),
 * that is "the server is unreachable", never "the room exists".
 */

export type RoomCheckResult = 'ok' | 'missing' | 'invalid' | 'unreachable';

export const ROOM_CODE_PATTERN = /^[A-Z0-9]{4,6}$/;

export const SERVER_UNREACHABLE_MESSAGE =
  'Could not reach the game server. Check your connection and try again. If you are hosting, Lite Pass & Play still works on this device.';

function isJson(res: Response): boolean {
  return (res.headers.get('content-type') ?? '').toLowerCase().includes('application/json');
}

export async function checkRoom(code: string): Promise<RoomCheckResult> {
  const clean = code.trim().toUpperCase();
  if (!ROOM_CODE_PATTERN.test(clean)) return 'invalid';
  try {
    const res = await fetch(`/api/rooms/${encodeURIComponent(clean)}`);
    if (!isJson(res)) return 'unreachable';
    if (res.status === 404) return 'missing';
    return res.ok ? 'ok' : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

export async function createRoomRequest(
  body: Record<string, unknown>
): Promise<{ code: string; hostSecret: string }> {
  let res: Response;
  try {
    res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }
  if (!isJson(res)) throw new Error(SERVER_UNREACHABLE_MESSAGE);
  const data = await res.json().catch(() => null);
  // 400 comes with something the host can fix, such as a word in their own questions.
  if (res.status === 400 && typeof data?.error === 'string') throw new Error(data.error);
  if (!res.ok) throw new Error(SERVER_UNREACHABLE_MESSAGE);
  if (!data || typeof data.code !== 'string' || typeof data.hostSecret !== 'string') {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }
  return { code: data.code, hostSecret: data.hostSecret };
}
