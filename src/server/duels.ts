import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import { ALL_EAST_AFRICAN_NICKNAMES, generateEastAfricanNickname } from '../lib/nicknameGenerator.ts';
import { getPackPrompts } from '../shared/curatedPacks.ts';
import {
  buildCuratedDeck,
  formatPromptCulturalNote,
  formatPromptOptions,
  formatPromptText,
  RECENT_PROMPT_MEMORY,
} from '../shared/decks.ts';
import {
  DUEL_CATEGORIES,
  DUEL_CODE,
  DUEL_KEY,
  DUEL_NAME_MAX,
  DUEL_PIN,
  duelPoints,
  MAX_DUEL_FRIENDS,
  normalizeDuelCategories,
  normalizeDuelLength,
  ONLINE_DUEL_LENGTH,
  type DuelCall,
  type DuelCategory,
  type DuelKind,
  type DuelPhase,
  type DuelQuestion,
  type DuelState,
  type DuelToPhone,
  type DuelToServer,
} from '../shared/duel.ts';
import { nameKey } from '../shared/playerNames.ts';
import { mergeSeen, noteSeen } from '../shared/repeats.ts';
import { AVATAR_OPTIONS, type PromptItem, type RoundFormat } from '../shared/types.ts';
import { isRudeName } from '../shared/rudeWords.ts';

const MAX_DUELS = 1000;
const IDLE_MS = 12 * 60 * 60 * 1000;
const CODE_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';

export interface DuelTimes {
  countdown: number;
  question: number;
  reveal: number;
  /** How long a stranger who lost connection is waited for. A friend is waited for without end. */
  stranger: number;
}

/** Twenty seconds is enough to read the longest question. The reveal ends sooner when both tap "next". */
const TIMES: DuelTimes = { countdown: 3_500, question: 20_000, reveal: 9_000, stranger: 20_000 };

/** How often the computer is right: beatable, but not a walkover. */
const COMPUTER_SKILL = 0.6;
const WRONG_PINS_A_MINUTE = 20;

interface Player {
  key: string;
  socket: WebSocket | null;
  name: string;
  avatar: string;
  recent: string[];
  score: number;
  wins: number;
  marks: number[];
  choice: number | null;
  earned: number;
  ready: boolean;
  wantsRematch: boolean;
  computer: boolean;
}

/** A phone with the game open that is not playing, and the earlier friends it knows. */
interface Watcher {
  key: string;
  pairs: Set<string>;
  quiet: boolean;
}

/** Somebody looking for a stranger to play. */
interface Seeker {
  ws: WebSocket;
  player: Player;
}

/** A question as dealt: `order` maps each button to the choice it stands for. */
interface Dealt {
  prompt: PromptItem;
  order: number[];
  correct: number;
}

interface Duel {
  code: string;
  kind: DuelKind;
  pin: string | null;
  /** The earlier friend this duel was started for. */
  forPair: string | null;
  declined: boolean;
  winner: 0 | 1 | null;
  players: [Player, Player | null];
  categories: DuelCategory[];
  length: number;
  phase: DuelPhase;
  game: number;
  index: number;
  deck: Dealt[];
  endsAt: number | null;
  phaseMs: number | null;
  timer: NodeJS.Timeout | null;
  lastUsed: number;
}

const SPORTS_IDS = new Set(getPackPrompts('sports_classics').map((p) => p.id));
/** Every question once. Ids from a phone are looked up here, so junk is dropped and nothing is stored twice. */
const KNOWN_IDS = new Map(getPackPrompts('all_star').map((p) => [p.id, p.id]));

function hasChoices(p: PromptItem): boolean {
  const n = p.options?.length ?? 0;
  return n >= 2 && typeof p.correctIndex === 'number' && p.correctIndex >= 0 && p.correctIndex < n;
}

function shuffled(count: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Both phones' shown questions in one list, oldest first, so that neither friend gets a repeat. */
export function joinRecent(a: readonly string[], b: readonly string[]): string[] {
  const seen = new Map<string, number>();
  noteSeen(seen, a);
  return mergeSeen(b, seen);
}

export function dealDuel(categories: readonly DuelCategory[], length: number, recentIds: readonly string[]): PromptItem[] {
  const chosen = new Set(categories.length > 0 ? categories : DUEL_CATEGORIES);
  const formats = new Set<RoundFormat>();
  for (const c of chosen) {
    if (c !== 'sports') formats.add(c);
  }
  if (chosen.has('sports')) {
    formats.add('pub_nostalgia');
    formats.add('una_uhakika');
  }
  return buildCuratedDeck({
    mode: 'squad',
    occasion: 'squad',
    energy: 'lit',
    totalRounds: length,
    spiceEnabled: false,
    formats: [...formats],
    recentIds,
    accept: (p) =>
      hasChoices(p) && (chosen.has(p.format as DuelCategory) || (chosen.has('sports') && SPORTS_IDS.has(p.id))),
  });
}

function categoryOf(prompt: PromptItem): DuelCategory {
  return SPORTS_IDS.has(prompt.id) ? 'sports' : (prompt.format as DuelCategory);
}

/**
 * Live duels between two phones. Held in memory: a server restart ends them.
 *
 * Each phone makes its own key, which is its place in the duel. It can close the page, lose
 * the network or go to WhatsApp to send the link, and carry on when it comes back.
 */
export class Duels {
  private duels = new Map<string, Duel>();
  private seats = new Map<WebSocket, { duel: Duel; seat: 0 | 1 }>();
  private pins = new Map<string, Duel>();
  /** People looking for a stranger. Two are matched at once, so more than one never waits for long. */
  private seekers: Seeker[] = [];
  /** Forgotten as soon as the phone leaves. */
  private watchers = new Map<WebSocket, Watcher>();
  private watchersOf = new Map<string, Set<WebSocket>>();
  /** Duels whose host is waiting for one particular earlier friend. */
  private calling = new Map<string, Duel>();
  private wrongPins = { minute: 0, byAddress: new Map<string, number>() };
  private times: DuelTimes;

  constructor(times: Partial<DuelTimes> = {}) {
    this.times = { ...TIMES, ...times };
  }

  /** For the link preview. A rude name is not passed on. */
  hostName(code: string): string | null {
    return this.duels.get(code)?.players[0].name ?? null;
  }

  /** `address` is only used to slow down somebody guessing codes, and is forgotten within a minute or so. */
  handleMessage(ws: WebSocket, raw: string, address = ''): void {
    let msg: DuelToServer;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'create') return this.create(ws, msg);
    if (msg.type === 'hello') return this.hello(ws, msg, address);
    if (msg.type === 'join') return this.join(ws, msg, address);
    if (msg.type === 'find') return this.find(ws, msg);
    if (msg.type === 'computer') return this.playComputer(ws, msg);
    if (msg.type === 'leave') return this.stopSeeking(ws);
    if (msg.type === 'watch') return this.watch(ws, msg);
    if (msg.type === 'decline') return this.decline(ws, msg.pair);

    const at = this.seats.get(ws);
    if (!at) return;
    const { duel, seat } = at;
    const me = duel.players[seat]!;
    duel.lastUsed = Date.now();

    if (msg.type === 'settings') {
      if (seat !== 0 || duel.kind !== 'friend' || (duel.phase !== 'lobby' && duel.phase !== 'final')) return;
      duel.categories = normalizeDuelCategories(msg.categories);
      duel.length = normalizeDuelLength(msg.length);
      // The friend agreed to a rematch on the old categories, so they are asked again.
      if (duel.players[1]) duel.players[1].wantsRematch = false;
      this.tell(duel);
    } else if (msg.type === 'start') {
      if (seat === 0 && duel.phase === 'lobby' && this.bothOnline(duel)) this.begin(duel);
    } else if (msg.type === 'answer') {
      const choices = duel.deck[duel.index]?.order.length ?? 0;
      if (duel.phase !== 'question' || msg.index !== duel.index || me.choice !== null) return;
      if (!Number.isInteger(msg.choice) || msg.choice < 0 || msg.choice >= choices) return;
      this.lockIn(duel, me, msg.choice);
    } else if (msg.type === 'next') {
      if (duel.phase !== 'reveal' || msg.index !== duel.index || me.ready) return;
      me.ready = true;
      if (duel.players.every((p) => p?.ready || !p?.socket)) this.advance(duel);
      else this.tell(duel);
    } else if (msg.type === 'rematch') {
      if (duel.phase !== 'final') return;
      me.wantsRematch = true;
      if (this.bothOnline(duel) && duel.players.every((p) => p?.wantsRematch)) this.begin(duel);
      else this.tell(duel);
    } else if (msg.type === 'finish') {
      if (duel.phase === 'paused' && duel.kind === 'friend') this.finish(duel);
    }
  }

  private lockIn(duel: Duel, player: Player, choice: number): void {
    player.choice = choice;
    const left = ((duel.endsAt ?? 0) - Date.now()) / this.times.question;
    player.earned = duelPoints(choice === duel.deck[duel.index].correct, left);
    if (duel.players.every((p) => p?.choice != null)) this.reveal(duel);
    else this.tell(duel);
  }

  handleClose(ws: WebSocket): void {
    this.stopWatching(ws);
    this.stopSeeking(ws);
    const at = this.seats.get(ws);
    this.seats.delete(ws);
    if (!at) return;
    const player = at.duel.players[at.seat];
    if (player?.socket !== ws) return;
    player.socket = null;
    // Nobody is left to wait for, so the reveal does not have to run its full time.
    if (at.duel.phase === 'reveal' && at.duel.players.some((p) => p?.socket && p.ready)) this.advance(at.duel);
    else this.tell(at.duel);
  }

  private newPlayer(msg: { key: string; name: unknown; avatar: unknown; recent: unknown }, other?: Player): Player {
    const typed = typeof msg.name === 'string' ? msg.name.replace(/\s+/g, ' ').trim().slice(0, DUEL_NAME_MAX) : '';
    // The phone refuses a rude name first. This is for whoever gets round the phone.
    let name = !typed || isRudeName(typed) ? 'Sunny Guest' : typed;
    if (other && nameKey(other.name) === nameKey(name)) name = `${name.slice(0, DUEL_NAME_MAX - 2)} 2`;
    const avatar = AVATAR_OPTIONS.some((a) => a.id === msg.avatar) ? (msg.avatar as string) : AVATAR_OPTIONS[0].id;
    const recent = Array.isArray(msg.recent)
      ? msg.recent.slice(-RECENT_PROMPT_MEMORY).flatMap((id) => KNOWN_IDS.get(id) ?? [])
      : [];
    return {
      key: msg.key, socket: null, name, avatar, recent,
      score: 0, wins: 0, marks: [], choice: null, earned: 0, ready: false, wantsRematch: false, computer: false,
    };
  }

  /** What a stranger sees: an animal and a name from our own list. Nothing anybody typed gets through. */
  private newStranger(msg: { key: string; name: unknown; avatar: unknown; recent: unknown }): Player {
    const name = ALL_EAST_AFRICAN_NICKNAMES.find((n) => n === msg.name) ?? generateEastAfricanNickname();
    return { ...this.newPlayer(msg), name };
  }

  private newDuel(kind: DuelKind, players: Duel['players'], categories: DuelCategory[], length: number): Duel {
    let code: string;
    do code = Array.from({ length: 8 }, () => CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)]).join('');
    while (this.duels.has(code));
    const duel: Duel = {
      code, kind, players, categories, length,
      pin: null, forPair: null, declined: false, winner: null,
      phase: 'lobby', game: 0, index: 0, deck: [], endsAt: null, phaseMs: null, timer: null, lastUsed: Date.now(),
    };
    this.duels.set(code, duel);
    return duel;
  }

  private create(ws: WebSocket, msg: Extract<DuelToServer, { type: 'create' }>): void {
    if (this.seats.has(ws) || !isKey(msg.key)) return;
    const pair = isKey(msg.pair) ? msg.pair : null;
    // Two friends who call each other at the same moment meet in one duel.
    const theirs = pair ? this.calling.get(pair) : undefined;
    if (theirs && pairOf(theirs.players[0].key, msg.key) === pair) {
      theirs.players[1] = this.newPlayer(msg, theirs.players[0]);
      return this.sit(ws, theirs, 1);
    }
    if (!this.makeRoom()) return this.send(ws, { type: 'closed', reason: 'busy' });
    const duel = this.newDuel(
      'friend', [this.newPlayer(msg), null], normalizeDuelCategories(msg.categories), normalizeDuelLength(msg.length)
    );
    duel.forPair = pair;
    do duel.pin = String(crypto.randomInt(1_000_000)).padStart(6, '0');
    while (this.pins.has(duel.pin));
    this.pins.set(duel.pin, duel);
    this.sit(ws, duel, 0);
  }

  private find(ws: WebSocket, msg: Extract<DuelToServer, { type: 'find' }>): void {
    if (this.seats.has(ws) || !isKey(msg.key)) return;
    if (this.seekers.some((s) => s.ws === ws)) return this.send(ws, { type: 'waiting' });
    // The same phone on a second page takes the place of the first, and is never matched with itself.
    const twin = this.seekers.find((s) => s.player.key === msg.key);
    if (twin) {
      this.stopSeeking(twin.ws);
      this.send(twin.ws, { type: 'closed', reason: 'moved' });
    }
    const player = this.newStranger(msg);
    const other = this.seekers.find((s) => s.ws.readyState === s.ws.OPEN);
    if (!other) {
      this.seekers.push({ ws, player });
      this.send(ws, { type: 'waiting' });
      return this.tellComputerDuels();
    }
    if (!this.makeRoom()) return this.send(ws, { type: 'closed', reason: 'busy' });
    this.stopSeeking(other.ws);
    if (player.name === other.player.name) player.name = generateEastAfricanNickname({ exclude: [player.name] });
    const duel = this.newDuel('online', [other.player, player], [], ONLINE_DUEL_LENGTH);
    this.takeSeat(other.ws, duel, 0);
    this.takeSeat(ws, duel, 1);
    this.begin(duel);
  }

  private stopSeeking(ws: WebSocket): void {
    const before = this.seekers.length;
    this.seekers = this.seekers.filter((s) => s.ws !== ws);
    if (this.seekers.length !== before) this.tellComputerDuels();
  }

  /** For when nobody else is looking. The computer is always shown as the computer. */
  private playComputer(ws: WebSocket, msg: Extract<DuelToServer, { type: 'computer' }>): void {
    if (this.seats.has(ws) || !isKey(msg.key)) return;
    if (!this.makeRoom()) return this.send(ws, { type: 'closed', reason: 'busy' });
    this.stopSeeking(ws);
    const player = this.newStranger(msg);
    const animals = AVATAR_OPTIONS.filter((a) => a.id !== player.avatar);
    const computer: Player = {
      ...this.newPlayer({ key: '', name: 'Computer', avatar: animals[crypto.randomInt(animals.length)].id, recent: [] }),
      computer: true,
    };
    const duel = this.newDuel('computer', [player, computer], [], ONLINE_DUEL_LENGTH);
    this.takeSeat(ws, duel, 0);
    this.begin(duel);
  }

  /** Lets people who are playing the computer know that a real opponent has turned up, or gone. */
  private tellComputerDuels(): void {
    for (const duel of this.duels.values()) {
      if (duel.kind === 'computer') this.tell(duel);
    }
  }

  private watch(ws: WebSocket, msg: Extract<DuelToServer, { type: 'watch' }>): void {
    if (!isKey(msg.key) || !Array.isArray(msg.pairs)) return;
    const pairs = new Set(msg.pairs.slice(0, MAX_DUEL_FRIENDS).filter(isKey));
    const before = this.watchers.get(ws);
    // A page that is looked at again asks the same thing again: only it needs the answer.
    const same = before?.key === msg.key && before.quiet === Boolean(msg.quiet) &&
      before.pairs.size === pairs.size && [...pairs].every((p) => before.pairs.has(p));
    if (same) return this.tellWatcher(ws);
    this.stopWatching(ws);
    this.watchers.set(ws, { key: msg.key, pairs, quiet: Boolean(msg.quiet) });
    for (const pair of pairs) {
      const phones = this.watchersOf.get(pair) ?? new Set();
      this.watchersOf.set(pair, phones.add(ws));
    }
    if (pairs.size === 0) this.tellWatcher(ws);
    else this.tellFriends(pairs);
  }

  private stopWatching(ws: WebSocket): void {
    const watcher = this.watchers.get(ws);
    if (!watcher) return;
    this.watchers.delete(ws);
    for (const pair of watcher.pairs) {
      const phones = this.watchersOf.get(pair)!;
      phones.delete(ws);
      if (phones.size === 0) this.watchersOf.delete(pair);
    }
    this.tellFriends(watcher.pairs);
  }

  private tellFriends(pairs: Iterable<string>): void {
    const phones = new Set<WebSocket>();
    for (const pair of pairs) {
      for (const ws of this.watchersOf.get(pair) ?? []) phones.add(ws);
    }
    for (const ws of phones) this.tellWatcher(ws);
  }

  private tellWatcher(ws: WebSocket): void {
    const { key, pairs, quiet } = this.watchers.get(ws)!;
    const calls: DuelCall[] = [];
    const here: string[] = [];
    // Only the two phones that make up a pair can produce it, so nobody else can listen in.
    const isFriend = (other: string, pair: string) => other !== key && pairOf(other, key) === pair;
    for (const pair of pairs) {
      const duel = this.calling.get(pair);
      if (duel && isFriend(duel.players[0].key, pair)) calls.push({ pair, code: duel.code });
      if (quiet) continue;
      const free = [...this.watchersOf.get(pair)!].some((other) => {
        const friend = this.watchers.get(other)!;
        return !friend.quiet && isFriend(friend.key, pair);
      });
      if (free) here.push(pair);
    }
    this.send(ws, { type: 'friends', calls, here });
  }

  private decline(ws: WebSocket, pair: unknown): void {
    const watcher = this.watchers.get(ws);
    const duel = isKey(pair) ? this.calling.get(pair) : undefined;
    if (!watcher || !duel || watcher.key === duel.players[0].key || pairOf(duel.players[0].key, watcher.key) !== pair) return;
    duel.declined = true;
    this.tell(duel);
  }

  /** Starts or stops ringing the friend this duel is for. */
  private updateCall(duel: Duel): void {
    const pair = duel.forPair;
    if (!pair) return;
    const [host, friend] = duel.players;
    const rings = duel.phase === 'lobby' && host.socket !== null && !friend?.socket && !duel.declined;
    if (rings === (this.calling.get(pair) === duel)) return;
    if (rings) this.calling.set(pair, duel);
    else this.calling.delete(pair);
    this.tellFriends([pair]);
  }

  /** Finds a duel by the code in its link or by its short code. Says why and returns null if there is none. */
  private lookUp(ws: WebSocket, code: unknown, address: string): Duel | null {
    if (typeof code !== 'string' || !DUEL_PIN.test(code)) {
      const duel = typeof code === 'string' && DUEL_CODE.test(code) ? this.duels.get(code) : undefined;
      if (!duel) this.send(ws, { type: 'closed', reason: 'gone' });
      return duel ?? null;
    }
    const minute = Math.floor(Date.now() / 60_000);
    if (this.wrongPins.minute !== minute) this.wrongPins = { minute, byAddress: new Map() };
    const wrong = this.wrongPins.byAddress.get(address) ?? 0;
    const duel = wrong < WRONG_PINS_A_MINUTE ? this.pins.get(code) : undefined;
    if (duel) return duel;
    this.wrongPins.byAddress.set(address, wrong + 1);
    this.send(ws, { type: 'closed', reason: wrong < WRONG_PINS_A_MINUTE ? 'nocode' : 'slow' });
    return null;
  }

  private hello(ws: WebSocket, msg: Extract<DuelToServer, { type: 'hello' }>, address: string): void {
    const duel = this.lookUp(ws, msg.code, address);
    if (!duel) return;
    const seat = isKey(msg.key) ? duel.players.findIndex((p) => p?.key === msg.key) : -1;
    if (seat === 0 || seat === 1) return this.sit(ws, duel, seat);
    if (!this.friendMayJoin(duel)) return this.send(ws, { type: 'closed', reason: 'full' });
    const [host] = duel.players;
    this.send(ws, {
      type: 'invite',
      invite: {
        hostName: host.name,
        hostAvatar: host.avatar,
        hostOnline: host.socket !== null,
        categories: duel.categories,
        length: duel.length,
      },
    });
  }

  private join(ws: WebSocket, msg: Extract<DuelToServer, { type: 'join' }>, address: string): void {
    if (this.seats.has(ws) || !isKey(msg.key)) return;
    const duel = this.lookUp(ws, msg.code, address);
    if (!duel) return;
    if (duel.players.some((p) => p?.key === msg.key)) return this.hello(ws, { type: 'hello', code: duel.code, key: msg.key }, address);
    if (!this.friendMayJoin(duel)) return this.send(ws, { type: 'closed', reason: 'full' });
    duel.players[1] = this.newPlayer(msg, duel.players[0]);
    this.sit(ws, duel, 1);
  }

  /**
   * The friend's place is free until somebody takes it. Before the first question it is also free
   * when that person is gone: WhatsApp opens links in its own browser, so the same friend often
   * comes back from another one, without the key.
   */
  private friendMayJoin(duel: Duel): boolean {
    const friend = duel.players[1];
    return !friend || (duel.phase === 'lobby' && !here(friend));
  }

  private sit(ws: WebSocket, duel: Duel, seat: 0 | 1): void {
    if (!this.takeSeat(ws, duel, seat)) return;
    if (duel.phase === 'paused' && this.bothOnline(duel)) this.countDown(duel);
    else this.tell(duel);
  }

  private takeSeat(ws: WebSocket, duel: Duel, seat: 0 | 1): boolean {
    const before = this.seats.get(ws);
    if (before && (before.duel !== duel || before.seat !== seat)) return false;
    const player = duel.players[seat]!;
    const previous = player.socket;
    if (previous && previous !== ws) {
      this.seats.delete(previous);
      this.send(previous, { type: 'closed', reason: 'moved' });
    }
    player.socket = ws;
    duel.lastUsed = Date.now();
    this.seats.set(ws, { duel, seat });
    return true;
  }

  private bothOnline(duel: Duel): boolean {
    return duel.players.every((p) => p && here(p));
  }

  private begin(duel: Duel): void {
    const [host, friend] = duel.players;
    if (!friend) return;
    if (duel.pin) this.pins.delete(duel.pin);
    duel.pin = null;
    duel.winner = null;
    duel.deck = dealDuel(duel.categories, duel.length, joinRecent(host.recent, friend.recent)).map((prompt) => {
      const order = shuffled(prompt.options!.length);
      return { prompt, order, correct: order.indexOf(prompt.correctIndex!) };
    });
    duel.index = 0;
    duel.game += 1;
    for (const p of [host, friend]) {
      p.score = 0;
      p.marks = [];
      p.wantsRematch = false;
    }
    this.countDown(duel);
  }

  private countDown(duel: Duel): void {
    this.enter(duel, 'countdown', this.times.countdown, () => this.ask(duel));
  }

  private ask(duel: Duel): void {
    const { id } = duel.deck[duel.index].prompt;
    for (const p of duel.players) {
      if (!p) continue;
      p.choice = null;
      p.earned = 0;
      p.recent = [...p.recent.filter((r) => r !== id), id].slice(-RECENT_PROMPT_MEMORY);
    }
    this.enter(duel, 'question', this.times.question, () => this.reveal(duel));
    if (duel.kind === 'computer') this.letComputerThink(duel);
  }

  private letComputerThink(duel: Duel): void {
    const { game, index } = duel;
    const computer = duel.players[1]!;
    const { order, correct } = duel.deck[index];
    const wrong = shuffled(order.length).find((i) => i !== correct)!;
    const choice = Math.random() < COMPUTER_SKILL ? correct : wrong;
    // Between a fifth and three fifths of the time: about 4 to 12 seconds.
    setTimeout(() => {
      if (duel.game === game && duel.index === index && duel.phase === 'question') this.lockIn(duel, computer, choice);
    }, this.times.question * (0.2 + Math.random() * 0.4));
  }

  private reveal(duel: Duel): void {
    const { correct } = duel.deck[duel.index];
    for (const p of duel.players) {
      if (!p) continue;
      p.score += p.earned;
      p.marks = [...p.marks, p.choice === correct ? 1 : 0];
      p.ready = false;
    }
    this.enter(duel, 'reveal', this.times.reveal, () => this.advance(duel));
  }

  private advance(duel: Duel): void {
    if (duel.index + 1 >= duel.deck.length) return this.finish(duel);
    duel.index += 1;
    if (this.bothOnline(duel)) this.ask(duel);
    else if (duel.kind === 'online') this.enter(duel, 'paused', this.times.stranger, () => this.finish(duel));
    else this.enter(duel, 'paused');
  }

  private finish(duel: Duel): void {
    const [host, friend] = duel.players;
    if (!friend) return;
    if (duel.kind === 'online' && duel.phase === 'paused' && here(host) !== here(friend)) duel.winner = here(host) ? 0 : 1;
    else duel.winner = host.score === friend.score ? null : host.score > friend.score ? 0 : 1;
    if (duel.winner !== null) duel.players[duel.winner]!.wins += 1;
    if (friend.computer) friend.wantsRematch = true;
    this.enter(duel, 'final');
  }

  private enter(duel: Duel, phase: DuelPhase, ms: number | null = null, then?: () => void): void {
    if (duel.timer) clearTimeout(duel.timer);
    duel.phase = phase;
    duel.phaseMs = ms;
    duel.endsAt = ms === null ? null : Date.now() + ms;
    duel.timer = ms === null || !then ? null : setTimeout(then, ms);
    this.tell(duel);
  }

  /** Makes space by dropping duels with nobody in them, the longest unused first. */
  private makeRoom(): boolean {
    const now = Date.now();
    const empty = [...this.duels.values()]
      .filter((d) => d.players.every((p) => !p?.socket))
      .sort((a, b) => a.lastUsed - b.lastUsed);
    for (const duel of empty) {
      if (this.duels.size < MAX_DUELS && now - duel.lastUsed < IDLE_MS) break;
      if (duel.timer) clearTimeout(duel.timer);
      this.duels.delete(duel.code);
      if (duel.pin) this.pins.delete(duel.pin);
    }
    return this.duels.size < MAX_DUELS;
  }

  private question(duel: Duel): DuelQuestion | null {
    const dealt = duel.deck[duel.index];
    if (!dealt || (duel.phase !== 'question' && duel.phase !== 'reveal')) return null;
    const { prompt, order } = dealt;
    const options = (mix: 'english' | 'swahili') => {
      const list = formatPromptOptions(prompt, mix) ?? prompt.options!;
      return order.map((i) => list[i]);
    };
    return {
      id: prompt.id,
      category: categoryOf(prompt),
      ...(prompt.pictureId && { pictureId: prompt.pictureId }),
      text: { en: formatPromptText(prompt, 'english'), sw: formatPromptText(prompt, 'swahili') },
      options: { en: options('english'), sw: options('swahili') },
    };
  }

  private tell(duel: Duel): void {
    this.updateCall(duel);
    const question = this.question(duel);
    const revealing = duel.phase === 'reveal';
    const show = (p: Player) => ({
      name: p.name,
      avatar: p.avatar,
      online: here(p),
      score: p.score,
      wins: p.wins,
      done: duel.phase === 'question' ? p.choice !== null : revealing && p.ready,
      marks: p.marks,
      choice: revealing ? p.choice : null,
      earned: revealing ? p.earned : 0,
      wantsRematch: p.wantsRematch,
    });
    const [host, friend] = duel.players;
    const dealt = duel.deck[duel.index];
    for (const seat of [0, 1] as const) {
      const player = duel.players[seat];
      if (!player?.socket) continue;
      const state: DuelState = {
        code: duel.code,
        kind: duel.kind,
        pin: seat === 0 ? duel.pin : null,
        pair: duel.kind !== 'friend' ? null : friend ? pairOf(host.key, friend.key) : duel.forPair,
        declined: duel.declined,
        personWaiting: duel.kind === 'computer' && this.seekers.length > 0,
        winner: duel.winner,
        you: seat,
        players: [show(host), friend && show(friend)],
        categories: duel.categories,
        length: duel.length,
        phase: duel.phase,
        game: duel.game,
        index: duel.index,
        total: duel.deck.length,
        question,
        yourChoice: question ? player.choice : null,
        reveal: revealing
          ? {
              correct: dealt.correct,
              note: {
                en: formatPromptCulturalNote(dealt.prompt, 'english'),
                sw: formatPromptCulturalNote(dealt.prompt, 'swahili'),
              },
            }
          : null,
        msLeft: duel.endsAt === null ? null : Math.max(0, duel.endsAt - Date.now()),
        phaseMs: duel.phaseMs,
      };
      this.send(player.socket, { type: 'state', state });
    }
  }

  private send(ws: WebSocket, msg: DuelToPhone): void {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  }
}

function here(player: Player): boolean {
  return player.computer || player.socket !== null;
}

/**
 * The name of two phones together. It is worked out from both phones' secret keys, so it is the same
 * each time they meet, the server need not keep it, and it gives neither phone the other's key.
 */
export function pairOf(a: string, b: string): string {
  return crypto.createHash('sha256').update([a, b].sort().join(':')).digest('hex').slice(0, 32);
}

function isKey(value: unknown): value is string {
  return typeof value === 'string' && DUEL_KEY.test(value);
}
