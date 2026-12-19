/**
 * M-Pesa pass payments (Daraja STK push), with Safaricom simulated.
 *   npm test
 */
import {
  DarajaClient,
  darajaTimestamp,
  maskPhone,
  MpesaPayments,
  normalizeKenyanPhone,
  parseStkCallback,
  PAYMENT_GIVE_UP_MS,
  readMpesaConfig,
  stkPassword,
  callbackTokenMatches,
  type FetchLike,
  type MpesaConfig,
  type PaymentGateway,
  type PaymentRecord,
} from '../src/server/mpesa.ts';

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ok: ${msg}`);
  } else {
    failed++;
    console.log(`  FAIL: ${msg}`);
  }
}

const ENV = {
  MPESA_CONSUMER_KEY: 'key',
  MPESA_CONSUMER_SECRET: 'secret',
  MPESA_SHORTCODE: '174379',
  MPESA_PASSKEY: 'passkey',
  MPESA_CALLBACK_BASE_URL: 'https://example.test/',
  MPESA_CALLBACK_TOKEN: 'a-long-random-callback-secret',
};

console.log('\nSettings');
{
  ok(readMpesaConfig({}) === null, 'payments stay off with no settings');
  ok(readMpesaConfig({ ...ENV, MPESA_PASSKEY: '' }) === null, 'payments stay off if one setting is missing');
  ok(readMpesaConfig({ ...ENV, MPESA_CALLBACK_BASE_URL: 'http://example.test' }) === null, 'the callback address must be https');
  ok(readMpesaConfig({ ...ENV, MPESA_CALLBACK_TOKEN: 'short' }) === null, 'a short callback secret is refused');
  const cfg = readMpesaConfig(ENV)!;
  ok(cfg.environment === 'sandbox', 'sandbox unless production is asked for');
  ok(cfg.callbackBaseUrl === 'https://example.test', 'trailing slash removed from callback address');
  ok(cfg.prices.night === 100 && cfg.prices.month === 400, 'default prices KES 100 and KES 400');
  const custom = readMpesaConfig({ ...ENV, MPESA_PRICE_NIGHT: '50', MPESA_PRICE_MONTH: 'abc' })!;
  ok(custom.prices.night === 50 && custom.prices.month === 400, 'prices can be changed; a bad price falls back');
  ok(cfg.partyB === '174379' && cfg.transactionType === 'CustomerPayBillOnline', 'paybill by default');
  const till = readMpesaConfig({ ...ENV, MPESA_TRANSACTION_TYPE: 'CustomerBuyGoodsOnline', MPESA_PARTY_B: '555555' })!;
  ok(till.transactionType === 'CustomerBuyGoodsOnline' && till.partyB === '555555', 'till (Buy Goods) supported');
}

console.log('\nPhone numbers and formats');
{
  ok(normalizeKenyanPhone('0712 345 678') === '254712345678', '07.. with spaces');
  ok(normalizeKenyanPhone('+254712345678') === '254712345678', '+254 form');
  ok(normalizeKenyanPhone('254112345678') === '254112345678', 'newer 01.. numbers');
  ok(normalizeKenyanPhone('712345678') === '254712345678', 'nine digits');
  ok(normalizeKenyanPhone('0212345678') === null, 'landline refused');
  ok(normalizeKenyanPhone('07123') === null, 'too short refused');
  ok(normalizeKenyanPhone('07123456789') === null, 'too long refused');
  ok(normalizeKenyanPhone('07abc45678') === null, 'letters refused');
  ok(maskPhone('254712345678') === '2547****5678', 'phone stored masked');
  // 2026-01-05 21:04:09 UTC is 2026-01-06 00:04:09 in Nairobi.
  ok(darajaTimestamp(Date.UTC(2026, 0, 5, 21, 4, 9)) === '20260106000409', 'timestamp in Nairobi time');
  ok(stkPassword('174379', 'pk', '20260106000409') === Buffer.from('174379pk20260106000409').toString('base64'), 'password = base64(shortcode+passkey+time)');
  ok(callbackTokenMatches('a-long-random-callback-secret', ENV.MPESA_CALLBACK_TOKEN), 'right callback secret accepted');
  ok(!callbackTokenMatches('guess', ENV.MPESA_CALLBACK_TOKEN), 'wrong callback secret refused');
}

function callback(id: string, code: number, amount?: number, receipt = 'SLK4H7XYZ1') {
  return {
    Body: {
      stkCallback: {
        MerchantRequestID: 'm-1',
        CheckoutRequestID: id,
        ResultCode: code,
        ResultDesc: code === 0 ? 'The service request is processed successfully.' : 'Request cancelled by user',
        ...(code === 0
          ? {
              CallbackMetadata: {
                Item: [
                  { Name: 'Amount', Value: amount },
                  { Name: 'MpesaReceiptNumber', Value: receipt },
                  { Name: 'PhoneNumber', Value: 254712345678 },
                ],
              },
            }
          : {}),
      },
    },
  };
}

console.log('\nReading Safaricom results');
{
  const p = parseStkCallback(callback('ws_CO_1', 0, 100));
  ok(p?.checkoutRequestId === 'ws_CO_1' && p.resultCode === 0 && p.amount === 100 && p.receipt === 'SLK4H7XYZ1', 'success message read');
  ok(parseStkCallback(callback('ws_CO_1', 1032))?.resultCode === 1032, 'cancel message read');
  ok(parseStkCallback({ hello: 'world' }) === null, 'junk ignored');
  ok(parseStkCallback(null) === null, 'empty body ignored');
}

/** A pretend Safaricom whose answers each test sets. */
function fakeGateway() {
  const state = {
    pushes: 0,
    queries: 0,
    accept: true,
    queryResult: null as { resultCode: number; resultDesc: string } | null,
    nextId: 1,
  };
  const gateway: PaymentGateway = {
    async stkPush() {
      state.pushes++;
      if (!state.accept) return { accepted: false, checkoutRequestId: '', merchantRequestId: '', message: 'Bad' };
      return { accepted: true, checkoutRequestId: `ws_CO_${state.nextId++}`, merchantRequestId: 'm', message: 'Success' };
    },
    async stkQuery() {
      state.queries++;
      return state.queryResult;
    },
  };
  return { state, gateway };
}

function setup() {
  const cfg = readMpesaConfig(ENV) as MpesaConfig;
  const { state, gateway } = fakeGateway();
  const granted: PaymentRecord[] = [];
  const saved: PaymentRecord[] = [];
  const pay = new MpesaPayments(
    cfg,
    gateway,
    (r) => {
      granted.push(r);
      return true;
    },
    { loadPayments: async () => [], savePayment: async (r) => void saved.push(r) }
  );
  return { pay, state, granted, saved };
}

console.log('\nPaying for a pass');
{
  const { pay, state, granted, saved } = setup();
  let err = '';
  try {
    await pay.start('google_1', 'night', '0712');
  } catch (e) {
    err = (e as Error).message;
  }
  ok(err.includes('Safaricom number') && state.pushes === 0, 'bad number refused before contacting M-Pesa');

  const rec = await pay.start('google_1', 'night', '0712345678', 1_000);
  ok(rec.status === 'pending' && rec.amount === 100 && rec.phoneMasked === '2547****5678', 'prompt sent; payment waiting at the night price');
  ok(saved.length === 1 && !JSON.stringify(saved[0]).includes('254712345678'), 'saved record never holds the full number');

  // A success message that Safaricom's own check does not back up gives nothing.
  state.queryResult = null;
  await pay.handleCallback(callback(rec.id, 0, 100));
  ok(pay.get(rec.id)?.status === 'pending' && granted.length === 0, 'unconfirmed success message gives no pass');

  // Confirmed by Safaricom: pass given once.
  state.queryResult = { resultCode: 0, resultDesc: 'ok' };
  await pay.handleCallback(callback(rec.id, 0, 100));
  ok(pay.get(rec.id)?.status === 'paid' && pay.get(rec.id)?.receipt === 'SLK4H7XYZ1', 'confirmed payment marked paid with receipt');
  ok(granted.length === 1 && granted[0].kind === 'night', 'night pass given');
  await pay.handleCallback(callback(rec.id, 0, 100));
  await pay.refresh(rec.id, 999_999);
  ok(granted.length === 1, 'repeat messages never give a second pass');

  const unknown = await pay.handleCallback(callback('ws_CO_unknown', 0, 100));
  ok(unknown === null && granted.length === 1, 'a message for a payment we never started is ignored');
}

console.log('\nWrong amounts, cancels and lost messages');
{
  const { pay, state, granted } = setup();
  const rec = await pay.start('github_2', 'month', '0712345678', 1_000);
  ok(rec.amount === 400, 'month pass priced at KES 400');
  state.queryResult = { resultCode: 0, resultDesc: 'ok' };
  await pay.handleCallback(callback(rec.id, 0, 1));
  ok(pay.get(rec.id)?.status === 'failed' && granted.length === 0, 'a payment of the wrong amount gives no pass');

  const c = await pay.start('github_2', 'night', '0712345678', 2_000);
  state.queryResult = { resultCode: 1032, resultDesc: 'cancelled' };
  await pay.handleCallback(callback(c.id, 1032));
  ok(pay.get(c.id)?.status === 'cancelled' && Boolean(pay.get(c.id)?.resultDesc?.includes('cancelled')), 'cancel on the phone shown plainly');

  // A fake "cancelled" message cannot hide a real payment.
  const real = await pay.start('github_2', 'night', '0712345678', 3_000);
  state.queryResult = { resultCode: 0, resultDesc: 'ok' };
  await pay.handleCallback(callback(real.id, 1032));
  ok(pay.get(real.id)?.status === 'paid' && granted.length === 1, 'Safaricom check wins over a fake cancel message');

  // Safaricom's message never arrives: the waiting screen's check finds the payment.
  const lost = await pay.start('twitch_3', 'night', '0712345678', 10_000);
  state.queryResult = null;
  await pay.refresh(lost.id, 12_000);
  ok(state.queries >= 0 && pay.get(lost.id)?.status === 'pending', 'no early check in the first seconds');
  const before = state.queries;
  await pay.refresh(lost.id, 30_000);
  ok(state.queries === before + 1 && pay.get(lost.id)?.status === 'pending', 'asks Safaricom once the payment has had time');
  await pay.refresh(lost.id, 31_000);
  ok(state.queries === before + 1, 'checks are spaced out');
  state.queryResult = { resultCode: 0, resultDesc: 'ok' };
  await pay.refresh(lost.id, 45_000);
  ok(pay.get(lost.id)?.status === 'paid' && granted.length === 2, 'lost message recovered by the direct check');

  // Nobody answers the prompt.
  const ignored = await pay.start('twitch_4', 'night', '0712345678', 100_000);
  state.queryResult = null;
  await pay.refresh(ignored.id, 100_000 + PAYMENT_GIVE_UP_MS + 1_000);
  ok(pay.get(ignored.id)?.status === 'failed', 'an unanswered prompt is given up after a few minutes');
  // ...but if it was paid after all, the late message still counts.
  state.queryResult = { resultCode: 0, resultDesc: 'ok' };
  await pay.handleCallback(callback(ignored.id, 0, 100));
  ok(pay.get(ignored.id)?.status === 'paid' && granted.length === 3, 'a late real payment is still honoured');
}

console.log('\nLimits and failures');
{
  const { pay, state } = setup();
  await pay.start('g_5', 'night', '0712345678', 1_000);
  await pay.start('g_5', 'night', '0712345678', 2_000);
  await pay.start('g_5', 'night', '0712345678', 3_000);
  let err = '';
  try {
    await pay.start('g_5', 'night', '0712345678', 4_000);
  } catch (e) {
    err = (e as Error).message;
  }
  ok(err.includes('waiting') && state.pushes === 3, 'no more than 3 waiting prompts at once');
  state.accept = false;
  err = '';
  try {
    await pay.start('g_6', 'night', '0712345678', 5_000);
  } catch (e) {
    err = (e as Error).message;
  }
  ok(err.includes('could not send'), 'M-Pesa refusing the prompt gives a plain message');
}

console.log('\nTalking to Daraja');
{
  const cfg = readMpesaConfig(ENV) as MpesaConfig;
  const calls: { url: string; init: { method: string; headers: Record<string, string>; body?: string } }[] = [];
  const fetchFn: FetchLike = async (url, init) => {
    calls.push({ url, init });
    if (url.includes('/oauth/')) return { ok: true, status: 200, json: async () => ({ access_token: 'tok', expires_in: '3599' }) };
    if (url.includes('processrequest'))
      return {
        ok: true,
        status: 200,
        json: async () => ({ ResponseCode: '0', CheckoutRequestID: 'ws_CO_9', MerchantRequestID: 'm9', CustomerMessage: 'Success' }),
      };
    return { ok: true, status: 200, json: async () => ({ ResultCode: '1032', ResultDesc: 'cancelled' }) };
  };
  const client = new DarajaClient(cfg, fetchFn);
  const push = await client.stkPush({ phone: '254712345678', amount: 100, accountReference: 'TouchGrassLongName', description: 'Night pass for TV' });
  ok(push.accepted && push.checkoutRequestId === 'ws_CO_9', 'prompt accepted');
  ok(calls[0].url === 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', 'signs in to the sandbox');
  ok(calls[0].init.headers.Authorization === `Basic ${Buffer.from('key:secret').toString('base64')}`, 'sign-in uses the app key and secret');
  const body = JSON.parse(calls[1].init.body ?? '{}');
  ok(body.CallBackURL === 'https://example.test/api/payments/mpesa/callback/a-long-random-callback-secret', 'callback address includes the secret');
  ok(body.AccountReference.length <= 12 && body.TransactionDesc.length <= 13, 'reference and description within Daraja limits');
  ok(body.PartyA === '254712345678' && body.Amount === 100 && body.TransactionType === 'CustomerPayBillOnline', 'payment details sent');
  const q = await client.stkQuery('ws_CO_9');
  ok(q?.resultCode === 1032, 'status check read');
  ok(calls.filter((c) => c.url.includes('/oauth/')).length === 1, 'sign-in token reused between calls');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
