/**
 * The place this browser holds in a room. Kept in localStorage, not sessionStorage:
 * sessionStorage is wiped when the tab closes, which made a returning player look new.
 */
export interface RoomSeat {
  playerId: string;
  token: string;
  savedAt: number;
}

type SeatStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const SEATS_KEY = 'tg_room_seats_v1';
/** Longer than any game night. Rooms themselves are cleared sooner on the server. */
export const SEAT_MAX_AGE_MS = 12 * 60 * 60 * 1000;

/** Used when the browser refuses storage, so a dropped connection still recovers. */
let memorySeats: Record<string, RoomSeat> = {};

function browserStorage(): SeatStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readSeats(storage: SeatStorage | null, now: number): Record<string, RoomSeat> {
  let seats: Record<string, RoomSeat> = { ...memorySeats };
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(SEATS_KEY) ?? 'null');
    if (parsed && typeof parsed === 'object') seats = { ...seats, ...(parsed as Record<string, RoomSeat>) };
  } catch {
    // Blocked or damaged storage: use what this page remembers.
  }
  return Object.fromEntries(
    Object.entries(seats).filter(
      ([, seat]) =>
        typeof seat?.playerId === 'string' &&
        typeof seat.token === 'string' &&
        now - seat.savedAt < SEAT_MAX_AGE_MS
    )
  );
}

function writeSeats(storage: SeatStorage | null, seats: Record<string, RoomSeat>): void {
  memorySeats = seats;
  try {
    if (Object.keys(seats).length > 0) storage?.setItem(SEATS_KEY, JSON.stringify(seats));
    else storage?.removeItem(SEATS_KEY);
  } catch {
    // Storage is full or blocked: the seat lasts until this page closes.
  }
}

export function loadSeat(roomCode: string, storage = browserStorage(), now = Date.now()): RoomSeat | null {
  return readSeats(storage, now)[roomCode.toUpperCase()] ?? null;
}

export function saveSeat(
  roomCode: string,
  seat: Pick<RoomSeat, 'playerId' | 'token'>,
  storage = browserStorage(),
  now = Date.now()
): void {
  writeSeats(storage, { ...readSeats(storage, now), [roomCode.toUpperCase()]: { ...seat, savedAt: now } });
}

export function clearSeat(roomCode: string, storage = browserStorage(), now = Date.now()): void {
  const seats = readSeats(storage, now);
  delete seats[roomCode.toUpperCase()];
  writeSeats(storage, seats);
}
