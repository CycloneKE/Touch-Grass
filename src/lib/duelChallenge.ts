import { BRAND_NAME } from '../shared/brand';
import { CURATED_DECK } from '../shared/decks';
import { REFERENCE_DECK } from '../shared/referenceDeck';
import { SPORTS_CLASSICS_DECK } from '../shared/sportsDeck';
import {
  formatPromptAnswer,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
} from '../shared/decks';
import type { LanguageMix, PromptItem } from '../shared/types';

/** 'nostalgia_reveal' is Guess the Reference. The old id stays because it is inside links people have already sent. */
export type DuelDeckId = 'mixed' | 'nostalgia_reveal' | 'sports' | 'sheng';

export const DUEL_QUESTION_COUNT = 6;

export const DUEL_DECK_META: Record<
  DuelDeckId,
  { label: string; swLabel: string; description: string; swDescription: string }
> = {
  mixed: {
    label: 'All-Star Mix',
    swLabel: 'Mchanganyiko',
    description: 'Sports, Sheng, Kenyan trivia and picture clues',
    swDescription: 'Michezo, Sheng, historia na madokezo ya picha',
  },
  sports: {
    label: 'Kenyan Sports',
    swLabel: 'Michezo ya Kenya',
    description: 'Harambee Stars, Olympics, Shujaa, Safari Rally & more',
    swDescription: 'Harambee Stars, Olimpiki, Shujaa, Safari Rally na zaidi',
  },
  nostalgia_reveal: {
    label: 'Guess the Reference',
    swLabel: 'Dokezo la Picha',
    description: 'Cartoons and adverts from a clue and a photo',
    swDescription: 'Katuni na matangazo kwa dokezo na picha',
  },
  sheng: {
    label: 'Sheng Showdown',
    swLabel: 'Pambano la Sheng',
    description: 'Quick-fire street slang',
    swDescription: 'Maneno ya mtaani, haraka haraka',
  },
};

export interface DuelChallengePayload {
  v: 1;
  seed: string;
  deckId: DuelDeckId;
  creatorName: string;
  creatorAvatar: string;
  creatorScore: number;
  answers: number[]; // 1 = correct, 0 = wrong per question
  /** Set on a result link: the player who sent the first challenge, and how they did. */
  opponent?: DuelPlayerResult;
}

export interface DuelPlayerResult {
  name: string;
  avatar: string;
  score: number;
  answers: number[];
}

export interface DuelQuestion {
  prompt: PromptItem;
  displayOrder: number[]; // maps displayed button index -> original option index
  correctDisplayIndex: number;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedStr: string): () => number {
  let state = hashSeed(seedStr) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getPoolForDeck(deckId: DuelDeckId): PromptItem[] {
  const hasFourOptions = (p: PromptItem) =>
    Array.isArray(p.options) &&
    p.options.length === 4 &&
    typeof p.correctIndex === 'number' &&
    p.correctIndex >= 0 &&
    p.correctIndex < 4;

  switch (deckId) {
    case 'sports':
      return SPORTS_CLASSICS_DECK.filter(hasFourOptions);
    case 'nostalgia_reveal':
      return REFERENCE_DECK.filter(hasFourOptions);
    case 'sheng':
      return CURATED_DECK.filter((p) => p.format === 'sheng_bluff' && hasFourOptions(p));
    case 'mixed':
    default: {
      const sports = SPORTS_CLASSICS_DECK.filter(hasFourOptions);
      const reveal = REFERENCE_DECK.filter(hasFourOptions);
      const sheng = CURATED_DECK.filter((p) => p.format === 'sheng_bluff' && hasFourOptions(p));
      const trivia = CURATED_DECK.filter(
        (p) => (p.format === 'kcpe_revenge' || p.format === 'kitendawili' || p.format === 'matatu_madness') && hasFourOptions(p)
      );
      return [...sports, ...reveal, ...sheng, ...trivia];
    }
  }
}

export function createDuelSeed(): string {
  const rand = Math.floor(Math.random() * 1e9).toString(36);
  const stamp = Date.now().toString(36).slice(-5);
  return `${stamp}${rand}`.slice(0, 10);
}

/** A new duel that repeats as few of the given questions as the deck allows. */
export function createFreshDuelSeed(deckId: DuelDeckId, seenIds: readonly string[]): string {
  let best = createDuelSeed();
  if (seenIds.length === 0) return best;
  let bestRepeats = Infinity;
  for (let i = 0; i < 60 && bestRepeats > 0; i++) {
    const seed = createDuelSeed();
    const repeats = buildDuelQuestions(seed, deckId).filter((q) => seenIds.includes(q.prompt.id)).length;
    if (repeats < bestRepeats) {
      best = seed;
      bestRepeats = repeats;
    }
  }
  return best;
}

/** Deterministically builds the exact same 6-question duel deck for both challengers. */
export function buildDuelQuestions(seed: string, deckId: DuelDeckId): DuelQuestion[] {
  const rng = makeRng(`${deckId}:${seed}`);
  let selected: PromptItem[];

  if (deckId === 'mixed') {
    const sports = seededShuffle(getPoolForDeck('sports'), rng).slice(0, 2);
    const reveal = seededShuffle(getPoolForDeck('nostalgia_reveal'), rng).slice(0, 2);
    const sheng = seededShuffle(getPoolForDeck('sheng'), rng).slice(0, 2);
    selected = seededShuffle([...sports, ...reveal, ...sheng], rng).slice(0, DUEL_QUESTION_COUNT);
  } else {
    selected = seededShuffle(getPoolForDeck(deckId), rng).slice(0, DUEL_QUESTION_COUNT);
  }

  return selected.map((prompt) => {
    const optionCount = prompt.options?.length ?? 4;
    const origOrder = Array.from({ length: optionCount }, (_, i) => i);
    const displayOrder = seededShuffle(origOrder, rng);
    const correctOrig = prompt.correctIndex ?? 0;
    const correctDisplayIndex = Math.max(0, displayOrder.indexOf(correctOrig));
    return {
      prompt,
      displayOrder,
      correctDisplayIndex,
    };
  });
}

export function getLocalizedDuelQuestion(q: DuelQuestion, languageMix: LanguageMix) {
  const baseOptions = formatPromptOptions(q.prompt, languageMix) ?? q.prompt.options ?? [];
  const options = q.displayOrder.map((origIdx) => baseOptions[origIdx] ?? '');
  return {
    text: formatPromptText(q.prompt, languageMix),
    options,
    answer: formatPromptAnswer(q.prompt, languageMix),
    note: formatPromptCulturalNote(q.prompt, languageMix),
  };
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

export function encodeDuelPayload(payload: DuelChallengePayload): string {
  const compact = JSON.stringify({
    v: 1,
    s: payload.seed,
    d: payload.deckId,
    n: payload.creatorName.trim().slice(0, 18),
    a: payload.creatorAvatar,
    sc: Math.max(0, Math.round(payload.creatorScore)),
    r: payload.answers.map((x) => (x ? 1 : 0)),
    ...(payload.opponent && {
      o: {
        n: payload.opponent.name.trim().slice(0, 18),
        a: payload.opponent.avatar,
        sc: Math.max(0, Math.round(payload.opponent.score)),
        r: payload.opponent.answers.map((x) => (x ? 1 : 0)),
      },
    }),
  });
  const encoded = new TextEncoder().encode(compact);
  return bytesToBase64Url(encoded);
}

const VALID_DECK_IDS: ReadonlySet<string> = new Set([
  'mixed',
  'nostalgia_reveal',
  'sports',
  'sheng',
]);

function readPlayer(json: Record<string, unknown>): DuelPlayerResult | null {
  if (typeof json.n !== 'string' || json.n.trim().length === 0) return null;
  return {
    name: json.n.trim().slice(0, 18),
    avatar: typeof json.a === 'string' && json.a ? json.a : 'simba',
    score: typeof json.sc === 'number' && Number.isFinite(json.sc) ? Math.max(0, Math.round(json.sc)) : 0,
    answers: Array.isArray(json.r)
      ? json.r.slice(0, DUEL_QUESTION_COUNT).map((x) => (x ? 1 : 0))
      : [],
  };
}

export function decodeDuelPayload(raw: string | null | undefined): DuelChallengePayload | null {
  if (!raw || typeof raw !== 'string' || raw.length > 1024) return null;
  try {
    const bytes = base64UrlToBytes(raw.trim());
    const json = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (json.v !== 1) return null;
    if (typeof json.s !== 'string' || json.s.length < 2 || json.s.length > 24) return null;
    if (typeof json.d !== 'string' || !VALID_DECK_IDS.has(json.d)) return null;
    const creator = readPlayer(json);
    if (!creator) return null;
    const opponent =
      json.o && typeof json.o === 'object' ? readPlayer(json.o as Record<string, unknown>) : null;
    return {
      v: 1,
      seed: json.s,
      deckId: json.d as DuelDeckId,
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

export function buildDuelShareUrl(origin: string, payload: DuelChallengePayload): string {
  const token = encodeDuelPayload(payload);
  return `${origin.replace(/\/$/, '')}/duel?d=${encodeURIComponent(token)}`;
}

/** Names both players, because anyone in a group chat may open the link. */
export function duelResultHeadline(payload: DuelChallengePayload, languageMix: LanguageMix): string {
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

export function formatDuelShareText(params: {
  payload: DuelChallengePayload;
  url: string;
  languageMix: LanguageMix;
}): string {
  const { payload, url, languageMix } = params;
  const deckTitle =
    languageMix === 'swahili'
      ? DUEL_DECK_META[payload.deckId].swLabel
      : DUEL_DECK_META[payload.deckId].label;
  const grid = payload.answers.map((ok) => (ok ? '🟩' : '🟥')).join('');
  const correct = payload.answers.reduce((sum, x) => sum + (x ? 1 : 0), 0);

  if (payload.opponent) {
    const { opponent } = payload;
    const theirGrid = opponent.answers.map((ok) => (ok ? '🟩' : '🟥')).join('');
    return [
      languageMix === 'swahili'
        ? `⚔️ *${BRAND_NAME.toUpperCase()} · MATOKEO YA PAMBANO*`
        : `⚔️ *${BRAND_NAME.toUpperCase()} · DUEL RESULT*`,
      duelResultHeadline(payload, languageMix),
      `${payload.creatorName}: *${payload.creatorScore} pts* ${grid}`,
      `${opponent.name}: *${opponent.score} pts* ${theirGrid}`,
      ``,
      languageMix === 'swahili' ? `Rudiana kwa maswali mapya:` : `Rematch on new questions:`,
      url,
    ].join('\n');
  }

  if (languageMix === 'swahili') {
    return [
      `⚔️ *${BRAND_NAME.toUpperCase()} · PAMBANO LA MARAFIKI*`,
      `${payload.creatorName} alipata *${payload.creatorScore} pts* (${correct}/${payload.answers.length}) — ${deckTitle}`,
      grid,
      ``,
      `Unaweza kunishinda? Gusa link ujaribu maswali yale yale:`,
      url,
    ].join('\n');
  }

  return [
    `⚔️ *${BRAND_NAME.toUpperCase()} · FRIEND DUEL*`,
    `${payload.creatorName} scored *${payload.creatorScore} pts* (${correct}/${payload.answers.length}) — ${deckTitle}`,
    grid,
    ``,
    `Think you can beat me on the exact same 6 questions?`,
    url,
  ].join('\n');
}
