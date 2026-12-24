import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import {
  CUP_LINK_ID,
  type CupPairRequest,
  type CupPhoneMessage,
  type CupToPhone,
  type CupToTv,
  type CupTvMessage,
} from '../shared/cupLink.ts';

const MAX_LINKS = 1000;
const MAX_REQUESTS = 6;
const IDLE_MS = 6 * 60 * 60 * 1000;

interface Link {
  tvKey: string;
  tv: WebSocket | null;
  phoneKey: string | null;
  phone: WebSocket | null;
  requests: Map<string, CupPairRequest & { socket: WebSocket }>;
  lastUsed: number;
}

interface Seat {
  linkId: string;
  role: 'tv' | 'phone' | 'waiting';
  requestId?: string;
}

function sameKey(a: string | null, b: unknown): boolean {
  if (!a || typeof b !== 'string' || a.length !== b.length) return false;
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const isKey = (value: unknown): value is string =>
  typeof value === 'string' && CUP_LINK_ID.test(value);

/**
 * Connects the TV running a pub cup to one moderator's phone.
 *
 * Scanning the code on the TV gives a phone nothing but a number. It can only control the cup
 * after that number is picked on the TV itself, and then no other phone can ask.
 *
 * Links are held in memory. The TV keeps its own keys and opens the link again after a server
 * restart, so the phone stays paired.
 */
export class CupLinks {
  private links = new Map<string, Link>();
  private seats = new Map<WebSocket, Seat>();

  handleMessage(ws: WebSocket, raw: string): void {
    let msg: CupTvMessage | CupPhoneMessage;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'tv:open') return this.openTv(ws, msg);
    if (msg.type === 'phone:hello') return this.greetPhone(ws, msg);

    const seat = this.seats.get(ws);
    const link = seat && this.links.get(seat.linkId);
    if (!seat || !link) return;
    link.lastUsed = Date.now();

    if (seat.role === 'tv' && msg.type === 'tv:accept') this.accept(link, seat.linkId, msg.requestId);
    else if (seat.role === 'tv' && msg.type === 'tv:snapshot') {
      this.toPhone(link.phone, { type: 'snapshot', snapshot: msg.snapshot });
    } else if (seat.role === 'tv' && msg.type === 'tv:end') this.end(link, seat.linkId);
    else if (seat.role === 'phone' && msg.type === 'phone:command') {
      this.toTv(link, { type: 'command', command: msg.command });
    }
  }

  handleClose(ws: WebSocket): void {
    const seat = this.seats.get(ws);
    this.seats.delete(ws);
    const link = seat && this.links.get(seat.linkId);
    if (!seat || !link) return;
    if (seat.role === 'tv' && link.tv === ws) {
      link.tv = null;
      this.toPhone(link.phone, { type: 'connected', tvOnline: false });
    } else if (seat.role === 'phone' && link.phone === ws) {
      link.phone = null;
      this.updateTv(link);
    } else if (seat.role === 'waiting' && seat.requestId && link.requests.delete(seat.requestId)) {
      this.updateTv(link);
    }
  }

  private openTv(ws: WebSocket, msg: Extract<CupTvMessage, { type: 'tv:open' }>): void {
    if (this.seats.has(ws) || !isKey(msg.linkId) || !isKey(msg.tvKey)) return;
    let link = this.links.get(msg.linkId);
    if (link && !sameKey(link.tvKey, msg.tvKey)) {
      this.send(ws, { type: 'refused' } satisfies CupToTv);
      return;
    }
    if (!link) {
      if (!this.makeRoom()) {
        ws.close();
        return;
      }
      link = {
        tvKey: msg.tvKey,
        tv: null,
        phoneKey: isKey(msg.phoneKey) ? msg.phoneKey : null,
        phone: null,
        requests: new Map(),
        lastUsed: 0,
      };
      this.links.set(msg.linkId, link);
    }
    link.lastUsed = Date.now();
    const previous = link.tv;
    link.tv = ws;
    this.seats.set(ws, { linkId: msg.linkId, role: 'tv' });
    if (previous) this.send(previous, { type: 'replaced' } satisfies CupToTv);
    // The phone was accepted but the TV lost its connection before it heard the key.
    if (link.phoneKey && !msg.phoneKey) this.toTv(link, { type: 'paired', phoneKey: link.phoneKey });
    this.updateTv(link);
    this.toPhone(link.phone, { type: 'connected', tvOnline: true });
  }

  private greetPhone(ws: WebSocket, msg: Extract<CupPhoneMessage, { type: 'phone:hello' }>): void {
    if (this.seats.has(ws)) return;
    const link = isKey(msg.linkId) ? this.links.get(msg.linkId) : undefined;
    if (!link) {
      this.toPhone(ws, { type: 'waiting' });
      return;
    }
    if (link.phoneKey) {
      if (!sameKey(link.phoneKey, msg.phoneKey)) {
        this.toPhone(ws, { type: 'refused', reason: 'taken' });
        return;
      }
      const previous = link.phone;
      link.phone = ws;
      link.lastUsed = Date.now();
      this.seats.set(ws, { linkId: msg.linkId, role: 'phone' });
      if (previous) this.toPhone(previous, { type: 'replaced' });
      this.toPhone(ws, { type: 'connected', tvOnline: link.tv !== null });
      this.updateTv(link);
      return;
    }
    if (link.requests.size >= MAX_REQUESTS) {
      this.toPhone(ws, { type: 'refused', reason: 'busy' });
      return;
    }
    const taken = new Set(Array.from(link.requests.values(), (r) => r.number));
    let number: string;
    do number = String(crypto.randomInt(10, 100));
    while (taken.has(number));
    const id = crypto.randomBytes(8).toString('hex');
    link.requests.set(id, { id, number, socket: ws });
    this.seats.set(ws, { linkId: msg.linkId, role: 'waiting', requestId: id });
    this.toPhone(ws, { type: 'number', number });
    this.updateTv(link);
  }

  private accept(link: Link, linkId: string, requestId: string): void {
    const chosen = link.requests.get(requestId);
    if (!chosen || link.phoneKey) return;
    link.phoneKey = crypto.randomBytes(16).toString('hex');
    link.phone = chosen.socket;
    for (const request of link.requests.values()) {
      if (request === chosen) continue;
      this.seats.delete(request.socket);
      this.toPhone(request.socket, { type: 'refused', reason: 'taken' });
    }
    link.requests.clear();
    this.seats.set(chosen.socket, { linkId, role: 'phone' });
    this.toPhone(chosen.socket, { type: 'paired', phoneKey: link.phoneKey });
    this.toPhone(chosen.socket, { type: 'connected', tvOnline: true });
    this.toTv(link, { type: 'paired', phoneKey: link.phoneKey });
    this.updateTv(link);
  }

  private end(link: Link, linkId: string): void {
    this.links.delete(linkId);
    for (const socket of [link.phone, ...Array.from(link.requests.values(), (r) => r.socket)]) {
      if (!socket) continue;
      this.seats.delete(socket);
      this.toPhone(socket, { type: 'refused', reason: 'ended' });
    }
    if (link.tv) this.seats.delete(link.tv);
  }

  /** Drops links nobody has used for hours. False when the server is truly full. */
  private makeRoom(): boolean {
    if (this.links.size < MAX_LINKS) return true;
    const now = Date.now();
    for (const [id, link] of this.links) {
      const empty = !link.tv && !link.phone && link.requests.size === 0;
      if (empty || now - link.lastUsed > IDLE_MS) this.drop(id, link);
    }
    return this.links.size < MAX_LINKS;
  }

  private drop(id: string, link: Link): void {
    this.links.delete(id);
    const sockets = [link.tv, link.phone, ...Array.from(link.requests.values(), (r) => r.socket)];
    for (const socket of sockets) {
      if (!socket) continue;
      this.seats.delete(socket);
      socket.close();
    }
  }

  private updateTv(link: Link): void {
    this.toTv(link, {
      type: 'link',
      phoneOnline: link.phone !== null,
      requests: Array.from(link.requests.values(), ({ id, number }) => ({ id, number })),
    });
  }

  private toTv(link: Link, msg: CupToTv): void {
    if (link.tv) this.send(link.tv, msg);
  }

  private toPhone(ws: WebSocket | null, msg: CupToPhone): void {
    if (ws) this.send(ws, msg);
  }

  private send(ws: WebSocket, msg: CupToTv | CupToPhone): void {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  }
}
