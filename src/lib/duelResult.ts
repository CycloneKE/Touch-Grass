/** A finished duel inside a link, so a group chat can see who won without the server keeping it. */
import { BRAND_NAME } from '../shared/brand';
import { DUEL_LENGTHS, DUEL_NAME_MAX } from '../shared/duel';
import type { LanguageMix } from '../shared/types';
import { isRudeName } from '../shared/rudeWords.ts';

const MAX_MARKS = Math.max(...DUEL_LENGTHS);

export interface DuelPlayerResult {
  name: string;
  avatar: string;
  score: number;
  answers: number[]; // 1 = correct, 0 = wrong per question
}

/**
 * Links from before duels were live used the same shape. Those without an opponent were
 * challenges: one friend had played and the other had not.
 */
export interface DuelResultPayload {
  creatorName: string;
  creatorAvatar: string;
  creatorScore: number;
  answers: number[];
  opponent?: DuelPlayerResult;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padLen = (4 - (b64url.length % 4)) % 4;
  const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  if (typeof atob === 'function') {
    const binary = atob(base64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

function packPlayer(name: string, avatar: string, score: number, answers: number[]) {
  return {
    n: name.trim().slice(0, DUEL_NAME_MAX),
    a: avatar,
    sc: Math.max(0, Math.round(score)),
    r: answers.map((x) => (x ? 1 : 0)),
  };
}

export function encodeDuelResult(payload: DuelResultPayload): string {
  const { creatorName, creatorAvatar, creatorScore, answers, opponent: o } = payload;
  const compact = JSON.stringify({
    v: 1,
    ...packPlayer(creatorName, creatorAvatar, creatorScore, answers),
    ...(o && { o: packPlayer(o.name, o.avatar, o.score, o.answers) }),
  });
  return bytesToBase64Url(new TextEncoder().encode(compact));
}

function readPlayer(json: Record<string, unknown>): DuelPlayerResult | null {
  if (typeof json.n !== 'string' || json.n.trim().length === 0) return null;
  // Anyone can write any name into a link.
  if (isRudeName(json.n)) return null;
  return {
    name: json.n.trim().slice(0, DUEL_NAME_MAX),
    avatar: typeof json.a === 'string' && json.a ? json.a : 'simba',
    score: typeof json.sc === 'number' && Number.isFinite(json.sc) ? Math.max(0, Math.round(json.sc)) : 0,
    answers: Array.isArray(json.r) ? json.r.slice(0, MAX_MARKS).map((x) => (x ? 1 : 0)) : [],
  };
}

export function decodeDuelResult(raw: string | null | undefined): DuelResultPayload | null {
  if (!raw || typeof raw !== 'string' || raw.length > 1024) return null;
  try {
    const bytes = base64UrlToBytes(raw.trim());
    const json = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (json.v !== 1) return null;
    const creator = readPlayer(json);
    if (!creator) return null;
    const opponent =
      json.o && typeof json.o === 'object' ? readPlayer(json.o as Record<string, unknown>) : null;
    return {
      creatorName: creator.name,
      creatorAvatar: creator.avatar,
      creatorScore: creator.score,
      answers: creator.answers,
      ...(opponent && { opponent }),
    };
  } catch {
    return null;
  }
}

export function buildDuelResultUrl(origin: string, payload: DuelResultPayload): string {
  return `${origin.replace(/\/$/, '')}/duel?d=${encodeURIComponent(encodeDuelResult(payload))}`;
}

/** Names both players, because anyone in a group chat may open the link. */
export function duelResultHeadline(payload: DuelResultPayload, languageMix: LanguageMix): string {
  const { opponent } = payload;
  if (!opponent) return '';
  const sw = languageMix === 'swahili';
  if (payload.creatorScore === opponent.score) {
    return sw
      ? `${payload.creatorName} na ${opponent.name} wametoka sare`
      : `${payload.creatorName} and ${opponent.name} tied`;
  }
  const [winner, loser] =
    payload.creatorScore > opponent.score
      ? [payload.creatorName, opponent.name]
      : [opponent.name, payload.creatorName];
  return sw ? `${winner} amemshinda ${loser}` : `${winner} beat ${loser}`;
}

export function formatDuelInvite(url: string, mix: string, length: number, languageMix: LanguageMix): string {
  return languageMix === 'swahili'
    ? `⚔️ Nakupa changamoto kwenye ${BRAND_NAME}: maswali ${length}, ${mix}. Tunajibu kwa wakati mmoja, nakusubiri hapa:\n${url}`
    : `⚔️ I challenge you on ${BRAND_NAME}: ${length} questions, ${mix}. We answer at the same time, and I am waiting for you here:\n${url}`;
}

export function formatDuelResultText(payload: DuelResultPayload, url: string, languageMix: LanguageMix): string {
  const { opponent } = payload;
  if (!opponent) return url;
  const sw = languageMix === 'swahili';
  const line = (name: string, score: number, answers: number[]) =>
    `${name}: *${score} pts* ${answers.map((ok) => (ok ? '🟩' : '🟥')).join('')}`;
  return [
    `⚔️ *${BRAND_NAME.toUpperCase()} · ${sw ? 'MATOKEO YA PAMBANO' : 'DUEL RESULT'}*`,
    duelResultHeadline(payload, languageMix),
    line(payload.creatorName, payload.creatorScore, payload.answers),
    line(opponent.name, opponent.score, opponent.answers),
    '',
    sw ? 'Mpe rafiki yako changamoto:' : 'Challenge a friend of your own:',
    url,
  ].join('\n');
}
