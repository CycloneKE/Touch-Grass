/**
 * Scrambles questions on their way to a phone and while they are kept on it, so that nobody reads
 * them by looking through the browser's storage or traffic. It is a curtain, not a lock: the app
 * has to be able to read them, so a programmer who takes the app apart could too.
 */
const WORD = 'touch-grass';

function scramble(bytes: Uint8Array): Uint8Array {
  let h = 2166136261;
  for (const c of WORD) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return bytes.map((byte) => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return byte ^ (h & 255);
  });
}

export function seal(value: unknown): string {
  const bytes = scramble(new TextEncoder().encode(JSON.stringify(value)));
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}

/** Throws when the text was not made by `seal`. */
export function unseal<T>(sealed: string): T {
  const bytes = Uint8Array.from(atob(sealed), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(scramble(bytes))) as T;
}
