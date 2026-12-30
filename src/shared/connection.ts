/** Sent by the server to every phone and TV in a room, so that a page can tell when its connection is dead. */
export const HEARTBEAT = JSON.stringify({ type: 'heartbeat' });
export const HEARTBEAT_EVERY_MS = 8_000;
/** Two missed heartbeats, with some room for a slow network. */
export const SILENT_TOO_LONG_MS = 20_000;
