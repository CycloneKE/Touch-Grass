/** Names that people would read as the same on the TV: "Mary", " mary " and "MARY". */
export function nameKey(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sent with an error when somebody joins under a name that is already in the room.
 * `dropped`: that player is not connected, so this may be the same person coming back.
 * `playing`: that player is connected, so this person needs a name of their own.
 */
export interface NameMatch {
  status: 'dropped' | 'playing';
  name: string;
  avatarId: string;
  score: number;
}

/** The socket was closed because the same player opened the game on another page. */
export const SEAT_MOVED_CLOSE_CODE = 4001;

/** The player pressed a button to leave, so the game need not wait for them to come back. */
export const LEFT_ROOM_CLOSE_CODE = 4002;
