/**
 * M-Pesa payments for host passes, through Safaricom's Daraja "STK push"
 * (Lipa na M-Pesa Online): the host types their number, their phone shows an
 * M-Pesa prompt, they enter their PIN, and Safaricom tells us the result.
 *
 * Safety rules this module keeps:
 * - A pass is only given after Safaricom's own status check says the payment
 *   succeeded, never on the word of an incoming message alone (anyone can send one).
 * - The amount paid must match the price of the pass asked for.
 * - Each payment can give a pass once, however many times it is confirmed.
 * - Phone numbers are stored masked (2547****1234), never in full.
 */

import crypto from 'node:crypto';
import { PASS_LABELS, type HostPassKind } from './hostAccounts.ts';

export type MpesaEnvironment = 'sandbox' | 'production';
export type MpesaTransactionType = 'CustomerPayBillOnline' | 'CustomerBuyGoodsOnline';

export interface MpesaConfig {
  environment: MpesaEnvironment;
  consumerKey: string;
  consumerSecret: string;
  /** The paybill number, or for a till, the store number (head office) Safaricom gave. */
  shortCode: string;
  passkey: string;
  transactionType: MpesaTransactionType;
  /** Who receives the money: the paybill, or the till number for Buy Goods. */
  partyB: string;
  /** Public https address of this server, e.g. https://touchgrass.co.ke */
  callbackBaseUrl: string;
  /** A long random secret that is part of the callback address, so strangers cannot guess it. */
  callbackToken: string;
  prices: Record<HostPassKind, number>;
}

export const DEFAULT_PASS_PRICES_KES: Record<HostPassKind, number> = {
  night: 100,
  month: 400,
};

function readPrice(raw: string | undefined, fallback: number): number {
  const n = Number((raw ?? '').trim());
  return Number.isInteger(n) && n >= 1 && n <= 150_000 ? n : fallback;
}

/**
 * Reads the M-Pesa settings from the server's environment variables. Returns
 * null (payments switched off) unless every required setting is present.
 */
export function readMpesaConfig(env: Record<string, string | undefined>): MpesaConfig | null {
  const get = (k: string) => (env[k] ?? '').trim();
  const consumerKey = get('MPESA_CONSUMER_KEY');
  const consumerSecret = get('MPESA_CONSUMER_SECRET');
  const shortCode = get('MPESA_SHORTCODE');
  const passkey = get('MPESA_PASSKEY');
  const callbackBaseUrl = get('MPESA_CALLBACK_BASE_URL').replace(/\/+$/, '');
  const callbackToken = get('MPESA_CALLBACK_TOKEN');
  if (!consumerKey || !consumerSecret || !shortCode || !passkey || !callbackBaseUrl || !callbackToken) {
    return null;
  }
  if (!/^https:\/\//.test(callbackBaseUrl)) return null;
  if (callbackToken.length < 16) return null;
  const transactionType: MpesaTransactionType =
    get('MPESA_TRANSACTION_TYPE') === 'CustomerBuyGoodsOnline' ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline';
  return {
    environment: get('MPESA_ENV') === 'production' ? 'production' : 'sandbox',
    consumerKey,
    consumerSecret,
    shortCode,
    passkey,
    transactionType,
    partyB: get('MPESA_PARTY_B') || shortCode,
    callbackBaseUrl,
    callbackToken,
    prices: {
      night: readPrice(env.MPESA_PRICE_NIGHT, DEFAULT_PASS_PRICES_KES.night),
      month: readPrice(env.MPESA_PRICE_MONTH, DEFAULT_PASS_PRICES_KES.month),
    },
  };
}

export function darajaBaseUrl(environment: MpesaEnvironment): string {
  return environment === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
}

/**
 * Turns the ways Kenyans write a phone number (0712 345 678, +254712345678,
 * 254712345678, 712345678, and the newer 01.. numbers) into the 2547XXXXXXXX
 * form M-Pesa expects. Returns null for anything that is not a Kenyan mobile number.
 */
export function normalizeKenyanPhone(input: string): string | null {
  const digits = (input ?? '').replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(digits)) return null;
  let local: string;
  if (digits.startsWith('254') && digits.length === 12) local = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 10) local = digits.slice(1);
  else if (digits.length === 9) local = digits;
  else return null;
  if (!/^[17]\d{8}$/.test(local)) return null;
  return `254${local}`;
}

/** 254712345678 becomes 2547****5678. */
export function maskPhone(phone: string): string {
  if (phone.length < 8) return '****';
  return `${phone.slice(0, 4)}****${phone.slice(-4)}`;
}

/** Daraja wants the time as YYYYMMDDHHmmss in Kenyan time (UTC+3). */
export function darajaTimestamp(now = Date.now()): string {
  const d = new Date(now + 3 * 60 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(
    d.getUTCMinutes()
  )}${p(d.getUTCSeconds())}`;
}

export function stkPassword(shortCode: string, passkey: string, timestamp: string): string {
  return Buffer.from(`${shortCode}${passkey}${timestamp}`).toString('base64');
}

export interface StkCallbackResult {
  checkoutRequestId: string;
  merchantRequestId: string;
  resultCode: number;
  resultDesc: string;
  amount?: number;
  receipt?: string;
}

/** Reads Safaricom's result message. Returns null if it is not shaped like one. */
export function parseStkCallback(body: unknown): StkCallbackResult | null {
  const cb = (body as { Body?: { stkCallback?: Record<string, unknown> } })?.Body?.stkCallback;
  if (!cb || typeof cb !== 'object') return null;
  const checkoutRequestId = cb.CheckoutRequestID;
  const merchantRequestId = cb.MerchantRequestID;
  const resultCode = Number(cb.ResultCode);
  if (typeof checkoutRequestId !== 'string' || !checkoutRequestId || !Number.isFinite(resultCode)) return null;
  const items = (cb.CallbackMetadata as { Item?: { Name?: string; Value?: unknown }[] } | undefined)?.Item ?? [];
  const find = (name: string) => items.find((i) => i?.Name === name)?.Value;
  const amount = Number(find('Amount'));
  const receipt = find('MpesaReceiptNumber');
  return {
    checkoutRequestId,
    merchantRequestId: typeof merchantRequestId === 'string' ? merchantRequestId : '',
    resultCode,
    resultDesc: typeof cb.ResultDesc === 'string' ? cb.ResultDesc.slice(0, 200) : '',
    amount: Number.isFinite(amount) ? amount : undefined,
    receipt: typeof receipt === 'string' ? receipt.slice(0, 32) : undefined,
  };
}

// ---------------------------------------------------------------------------
// Talking to Safaricom
// ---------------------------------------------------------------------------

export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export class DarajaClient {
  private token: { value: string; expiresAt: number } | null = null;

  constructor(
    private readonly config: MpesaConfig,
    private readonly fetchFn: FetchLike = fetch as unknown as FetchLike
  ) {}

  private get base(): string {
    return darajaBaseUrl(this.config.environment);
  }

  private async accessToken(now = Date.now()): Promise<string> {
    if (this.token && this.token.expiresAt > now + 60_000) return this.token.value;
    const basic = Buffer.from(`${this.config.consumerKey}:${this.config.consumerSecret}`).toString('base64');
    const res = await this.fetchFn(`${this.base}/oauth/v1/generate?grant_type=client_credentials`, {
      method: 'GET',
      headers: { Authorization: `Basic ${basic}` },
    });
    const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: string | number };
    if (!res.ok || !data.access_token) throw new Error(`M-Pesa sign-in failed (${res.status})`);
    const seconds = Number(data.expires_in) || 3599;
    this.token = { value: data.access_token, expiresAt: now + seconds * 1000 };
    return data.access_token;
  }

  private async post(path: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const token = await this.accessToken();
    const res = await this.fetchFn(`${this.base}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.status === 401) this.token = null;
    return { ...data, __httpStatus: res.status, __ok: res.ok };
  }

  /** Sends the M-Pesa prompt to the customer's phone. */
  async stkPush(args: { phone: string; amount: number; accountReference: string; description: string }) {
    const timestamp = darajaTimestamp();
    const data = await this.post('/mpesa/stkpush/v1/processrequest', {
      BusinessShortCode: this.config.shortCode,
      Password: stkPassword(this.config.shortCode, this.config.passkey, timestamp),
      Timestamp: timestamp,
      TransactionType: this.config.transactionType,
      Amount: args.amount,
      PartyA: args.phone,
      PartyB: this.config.partyB,
      PhoneNumber: args.phone,
      CallBackURL: `${this.config.callbackBaseUrl}/api/payments/mpesa/callback/${this.config.callbackToken}`,
      AccountReference: args.accountReference.slice(0, 12),
      TransactionDesc: args.description.slice(0, 13),
    });
    const accepted = data.__ok === true && String(data.ResponseCode) === '0' && typeof data.CheckoutRequestID === 'string';
    return {
      accepted,
      checkoutRequestId: typeof data.CheckoutRequestID === 'string' ? data.CheckoutRequestID : '',
      merchantRequestId: typeof data.MerchantRequestID === 'string' ? data.MerchantRequestID : '',
      message:
        (typeof data.CustomerMessage === 'string' && data.CustomerMessage) ||
        (typeof data.errorMessage === 'string' && data.errorMessage) ||
        (typeof data.ResponseDescription === 'string' && data.ResponseDescription) ||
        '',
    };
  }

  /**
   * Asks Safaricom directly how a payment ended. Returns the result code
   * (0 = paid), or null while the customer has not finished yet.
   */
  async stkQuery(checkoutRequestId: string): Promise<{ resultCode: number; resultDesc: string } | null> {
    const timestamp = darajaTimestamp();
    const data = await this.post('/mpesa/stkpushquery/v1/query', {
      BusinessShortCode: this.config.shortCode,
      Password: stkPassword(this.config.shortCode, this.config.passkey, timestamp),
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    });
    if (data.ResultCode === undefined || data.ResultCode === null || data.ResultCode === '') return null;
    const resultCode = Number(data.ResultCode);
    if (!Number.isFinite(resultCode)) return null;
    return { resultCode, resultDesc: typeof data.ResultDesc === 'string' ? data.ResultDesc.slice(0, 200) : '' };
  }
}

// ---------------------------------------------------------------------------
// Payment records
// ---------------------------------------------------------------------------

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export interface PaymentRecord {
  /** Safaricom's CheckoutRequestID: the payment's id everywhere. */
  id: string;
  merchantRequestId: string;
  accountId: string;
  kind: HostPassKind;
  amount: number;
  phoneMasked: string;
  status: PaymentStatus;
  receipt?: string;
  resultDesc?: string;
  /** True once the pass for this payment has been added to the account. */
  passGranted: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PaymentPersistence {
  loadPayments(): Promise<PaymentRecord[] | null>;
  savePayment(record: PaymentRecord): Promise<void>;
}

export interface PaymentGateway {
  stkPush: DarajaClient['stkPush'];
  stkQuery: DarajaClient['stkQuery'];
}

/** Safaricom result codes, in words a host understands. */
export function paymentResultMessage(resultCode: number): string {
  switch (resultCode) {
    case 0:
      return 'Payment received.';
    case 1032:
      return 'The payment was cancelled on the phone.';
    case 1:
      return 'There was not enough money in M-Pesa for this payment.';
    case 2001:
      return 'The M-Pesa PIN was wrong. Please try again.';
    case 1037:
    case 1019:
      return 'The phone did not answer in time. Please try again with the phone unlocked.';
    default:
      return 'The payment did not go through. Please try again.';
  }
}

const PENDING_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const PENDING_LIMIT = 3;
/** A prompt nobody answered is given up on after this long. */
export const PAYMENT_GIVE_UP_MS = 3 * 60 * 1000;
const QUERY_SPACING_MS = 10_000;

export class MpesaPayments {
  private readonly records = new Map<string, PaymentRecord>();
  private readonly lastQueryAt = new Map<string, number>();

  constructor(
    private readonly config: MpesaConfig,
    private readonly gateway: PaymentGateway,
    private readonly onPaid: (record: PaymentRecord) => boolean,
    private readonly persistence?: PaymentPersistence
  ) {}

  get prices(): Record<HostPassKind, number> {
    return this.config.prices;
  }

  async load(): Promise<number> {
    const rows = (await this.persistence?.loadPayments()) ?? [];
    for (const r of rows) if (r?.id) this.records.set(r.id, r);
    return rows.length;
  }

  get(id: string): PaymentRecord | undefined {
    return this.records.get(id);
  }

  list(limit = 200): PaymentRecord[] {
    return [...this.records.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  }

  private save(record: PaymentRecord) {
    this.records.set(record.id, record);
    void this.persistence?.savePayment(record);
  }

  /** Sends the M-Pesa prompt. Throws an Error with a message fit to show the host. */
  async start(accountId: string, kind: HostPassKind, phoneInput: string, now = Date.now()): Promise<PaymentRecord> {
    const phone = normalizeKenyanPhone(phoneInput);
    if (!phone) throw new Error('Enter a Safaricom number, for example 0712 345 678.');
    const recentPending = [...this.records.values()].filter(
      (r) => r.accountId === accountId && r.status === 'pending' && now - r.createdAt < PENDING_LIMIT_WINDOW_MS
    ).length;
    if (recentPending >= PENDING_LIMIT) {
      throw new Error('You have a few payments waiting. Finish or cancel them on your phone, then try again in a few minutes.');
    }
    const amount = this.config.prices[kind];
    const result = await this.gateway.stkPush({
      phone,
      amount,
      accountReference: 'TouchGrass',
      description: PASS_LABELS[kind],
    });
    if (!result.accepted || !result.checkoutRequestId) {
      throw new Error('M-Pesa could not send the prompt right now. Please try again in a moment.');
    }
    const record: PaymentRecord = {
      id: result.checkoutRequestId,
      merchantRequestId: result.merchantRequestId,
      accountId,
      kind,
      amount,
      phoneMasked: maskPhone(phone),
      status: 'pending',
      passGranted: false,
      createdAt: now,
      updatedAt: now,
    };
    this.save(record);
    return record;
  }

  /** Marks a payment paid and gives the pass, once only. */
  private settlePaid(record: PaymentRecord, receipt: string | undefined, now: number): PaymentRecord {
    const updated: PaymentRecord = {
      ...record,
      status: 'paid',
      receipt: receipt ?? record.receipt,
      resultDesc: 'Payment received.',
      updatedAt: now,
    };
    if (!updated.passGranted) {
      updated.passGranted = this.onPaid(updated);
    }
    this.save(updated);
    return updated;
  }

  private settleFailed(record: PaymentRecord, resultCode: number, now: number): PaymentRecord {
    const updated: PaymentRecord = {
      ...record,
      status: resultCode === 1032 ? 'cancelled' : 'failed',
      resultDesc: paymentResultMessage(resultCode),
      updatedAt: now,
    };
    this.save(updated);
    return updated;
  }

  /**
   * Handles Safaricom's result message. Success is only accepted after asking
   * Safaricom directly, and only if the amount matches the price.
   */
  async handleCallback(body: unknown, now = Date.now()): Promise<PaymentRecord | null> {
    const parsed = parseStkCallback(body);
    if (!parsed) return null;
    const record = this.records.get(parsed.checkoutRequestId);
    if (!record) return null;
    if (record.status === 'paid') return record;
    // A payment we gave up on can still turn out paid; anything else already settled stays as it is.
    if (record.status !== 'pending' && parsed.resultCode !== 0) return record;

    if (parsed.resultCode !== 0) {
      // A failure report changes nothing that matters, but check it anyway so a fake
      // "cancelled" message cannot hide a real payment.
      const confirmed = await this.gateway.stkQuery(record.id).catch(() => null);
      if (confirmed && confirmed.resultCode === 0) return this.settlePaid(record, parsed.receipt, now);
      if (confirmed) return this.settleFailed(record, confirmed.resultCode, now);
      return this.settleFailed(record, parsed.resultCode, now);
    }

    if (parsed.amount !== undefined && parsed.amount !== record.amount) {
      const updated = { ...record, status: 'failed' as const, resultDesc: 'Amount did not match the pass price.', updatedAt: now };
      this.save(updated);
      return updated;
    }
    const confirmed = await this.gateway.stkQuery(record.id).catch(() => null);
    if (!confirmed || confirmed.resultCode !== 0) {
      // Not confirmed yet: leave it pending; the host's screen keeps checking.
      return record;
    }
    return this.settlePaid(record, parsed.receipt, now);
  }

  /**
   * The host's screen calls this while waiting. If Safaricom's message has not
   * arrived, ask Safaricom directly (at most every 10 seconds per payment).
   */
  async refresh(id: string, now = Date.now()): Promise<PaymentRecord | undefined> {
    const record = this.records.get(id);
    if (!record || record.status !== 'pending') return record;
    const last = this.lastQueryAt.get(id) ?? 0;
    if (now - record.createdAt < 15_000 || now - last < QUERY_SPACING_MS) return record;
    this.lastQueryAt.set(id, now);
    const confirmed = await this.gateway.stkQuery(id).catch(() => null);
    if (confirmed) {
      return confirmed.resultCode === 0 ? this.settlePaid(record, undefined, now) : this.settleFailed(record, confirmed.resultCode, now);
    }
    if (now - record.createdAt > PAYMENT_GIVE_UP_MS) {
      const updated = { ...record, status: 'failed' as const, resultDesc: 'No answer from the phone. Please try again.', updatedAt: now };
      this.save(updated);
      return updated;
    }
    return record;
  }
}

/** Compares a secret from a URL with the expected one without leaking timing. */
export function callbackTokenMatches(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate ?? '').digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
