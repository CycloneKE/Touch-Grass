import { BRAND_NAME } from './src/shared/brand.ts';
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import { AiGenerationTimeoutError, generateCustomAiRound } from './src/server/aiGenerator.ts';
import {
  AiAllowance,
  aiLimitMessage,
  allowanceKey,
  type AiTier,
} from './src/server/aiAllowance.ts';
import {
  activePass,
  HostAccountStore,
  hostAccountIdFor,
  isPassKind,
  PASS_LABELS,
  type HostAccount,
  type HostIdentity,
} from './src/server/hostAccounts.ts';
import { normalizeSavedEvent } from './src/shared/events.ts';
import {
  callbackTokenMatches,
  DarajaClient,
  MpesaPayments,
  paymentResultMessage,
  readMpesaConfig,
  type PaymentRecord,
} from './src/server/mpesa.ts';
import { GameEngine, validateContributorContact } from './src/server/gameEngine.ts';
import { llmsTxt, robotsTxt, sitemapXml } from './src/server/findable.ts';
import { withLinkPreview } from './src/server/linkPreview.ts';
import { Groups } from './src/server/groups.ts';
import { WeeklyPlayers } from './src/server/weeklyPlayers.ts';
import { DailyDeviceRateLimiter } from './src/server/moderation.ts';
import { findRudeWord, isRudeName, RUDE_NAME_MESSAGE } from './src/shared/rudeWords.ts';
import { HEARTBEAT, HEARTBEAT_EVERY_MS } from './src/shared/connection.ts';
import { CupLinks } from './src/server/cupLinks.ts';
import { Duels } from './src/server/duels.ts';
import { DUEL_HOUR_CALENDAR_PATH, DUEL_HOUR_PATH, duelHourCalendar } from './src/shared/duelHour.ts';
import { OWN_DRAFT_ID, OwnDraftStore } from './src/server/ownDrafts.ts';
import { normalizeOwnCategory, type OwnCategory } from './src/shared/ownQuestions.ts';
import {
  SESSION_COOKIE_NAME,
  SOCIAL_PROVIDERS,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteSocialSession,
  fetchSocialUserProfile,
  configuredAppUrl,
  getExpectedOrigin,
  getProviderCredentials,
  getRedirectUri,
  getSocialSession,
  isAllowedRequestOrigin,
  isSocialProvider,
  renderOAuthCallbackHtml,
  saveSocialSession,
  type SocialProviderId,
} from './src/server/oauthHelpers.ts';
import { dailyTurn } from './src/server/dailyQuiz.ts';
import { dealOnePhone, offlineSet, questionCounts } from './src/server/onePhoneGames.ts';
import { CURATED_PACKS, getPackPrompts } from './src/shared/curatedPacks.ts';
import { seal } from './src/shared/sealed.ts';
import { normalizeLanguageMix, RIDDLE_ORIGIN_OPTIONS } from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const engine = new GameEngine();
  await Promise.race([
    engine.initPersistence(),
    new Promise<void>((resolve) => setTimeout(resolve, 8000)),
  ]);
  const hostAccounts = new HostAccountStore(engine.getStore());
  await Promise.race([
    hostAccounts.load().catch(() => 0),
    new Promise<number>((resolve) => setTimeout(() => resolve(0), 5000)),
  ]);
  const aiAllowance = new AiAllowance();

  // Group boards: a name and its results. Read once, then saved as they change.
  const groups = new Groups(engine.getStore());
  engine.onRankedNight = (groupId, result) => groups.addNight(groupId, result);
  await Promise.race([
    groups.sync().catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 5000)),
  ]);
  setInterval(() => void groups.sync().catch(() => undefined), 5 * 60 * 1000);

  // The weekly board for single players. Checked every minute, so that a closed week goes at once.
  const weekly = new WeeklyPlayers(engine.getStore());
  await Promise.race([
    weekly.sync().catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 5000)),
  ]);
  setInterval(() => void weekly.sync().catch(() => undefined), 60 * 1000);

  // Question ratings: read once, then save every five minutes and when the server stops.
  await Promise.race([
    engine.syncRatings().catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 5000)),
  ]);
  setInterval(() => void engine.syncRatings().catch(() => undefined), 5 * 60 * 1000);
  const stop = async () => {
    await Promise.race([
      Promise.all([engine.saveRatingsNow(), groups.sync(), weekly.sync()]).catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, 5000)),
    ]);
    process.exit(0);
  };
  process.once('SIGTERM', () => void stop());
  process.once('SIGINT', () => void stop());

  // M-Pesa is switched on only when all its settings are present (see .env.example).
  const mpesaConfig = readMpesaConfig(process.env);
  const payments = mpesaConfig
    ? new MpesaPayments(
        mpesaConfig,
        new DarajaClient(mpesaConfig),
        (record) => Boolean(hostAccounts.grantPass(record.accountId, record.kind, 'mpesa', record.receipt ?? record.id)),
        engine.getStore()
      )
    : null;
  if (payments) {
    await Promise.race([
      payments.load().catch(() => 0),
      new Promise<number>((resolve) => setTimeout(() => resolve(0), 5000)),
    ]);
  }
  console.log(`[payments] M-Pesa ${mpesaConfig ? `on (${mpesaConfig.environment})` : 'off: settings missing'}`);
  const riddleRateLimiter = new DailyDeviceRateLimiter(3, 15);
  const aiIpRateLimiter = new DailyDeviceRateLimiter(20, 20);
  const reportIpRateLimiter = new DailyDeviceRateLimiter(10, 10);
  // Phones on one mobile network often share an address, so these are generous.
  const groupIpRateLimiter = new DailyDeviceRateLimiter(40, 40);
  const groupReportRateLimiter = new DailyDeviceRateLimiter(10, 10);
  const weeklyJoinLimiter = new DailyDeviceRateLimiter(300, 300);
  const nicknameReportLimiter = new DailyDeviceRateLimiter(10, 10);
  const dayTotalsLimiter = new DailyDeviceRateLimiter(500, 500);
  const dealLimiter = new DailyDeviceRateLimiter(3000, 3000);
  const offlineSetLimiter = new DailyDeviceRateLimiter(200, 200);
  const adminLoginFailures = new Map<string, { count: number; lockedUntil: number }>();
  const adminSessions = new Map<string, number>();

  function getClientIp(req: Request): string {
    return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  }

  /**
   * Who is signed in, or null for guests. Saves nothing.
   * Discord, Twitch and GitHub sign-ins arrive as a session cookie; Google sign-in
   * arrives as a Firebase proof in the Authorization header, checked with Firebase.
   */
  async function getSignedIn(req: Request): Promise<HostIdentity | null> {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const profile = getSocialSession(sid);
    if (profile) {
      return {
        id: profile.id,
        provider: profile.provider,
        displayName: profile.displayName,
        email: profile.email,
      };
    }
    const authHeader = req.headers.authorization ?? '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) return null;
    const google = await engine.getStore().verifySignInToken(idToken);
    if (!google) return null;
    return {
      id: google.uid,
      provider: 'google',
      displayName: google.name || google.email?.split('@')[0] || 'Host',
      email: google.email,
    };
  }

  /** The signed-in host's account (created on first visit), or null for guests. */
  async function getHostAccount(req: Request): Promise<HostAccount | null> {
    const person = await getSignedIn(req);
    return person && hostAccounts.getOrCreate(person);
  }

  function aiTierFor(account: HostAccount | null): AiTier {
    if (!account) return 'guest';
    return activePass(account) ? 'pass' : 'free';
  }

  /** What a host can see about their own account. */
  function hostSummary(account: HostAccount | null, ip: string) {
    const tier = aiTierFor(account);
    const pass = activePass(account);
    return {
      signedIn: Boolean(account),
      displayName: account?.displayName ?? null,
      pass: pass
        ? { kind: pass.kind, label: PASS_LABELS[pass.kind], expiresAt: pass.expiresAt }
        : null,
      ai: aiAllowance.status(allowanceKey(account?.id ?? null, ip), tier),
    };
  }

  function getEnvAdminPassword(): string {
    return (process.env.ADMIN_PASSWORD ?? '').trim();
  }

  function verifyAdminPassword(candidate: string): boolean {
    const envPwd = getEnvAdminPassword();
    if (!candidate || !envPwd) return false;
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPwd).digest();
    return crypto.timingSafeEqual(a, b);
  }

  function issueAdminToken(): string {
    const token = crypto.randomBytes(24).toString('hex');
    adminSessions.set(token, Date.now() + 4 * 60 * 60 * 1000);
    return token;
  }

  function requireAdmin(req: Request, res: Response, next: NextFunction) {
    if (!getEnvAdminPassword()) {
      res.status(403).json({ error: 'Admin is disabled until ADMIN_PASSWORD is configured.' });
      return;
    }
    const authHeader = req.headers.authorization ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Admin sign-in required.' });
      return;
    }
    const expiresAt = adminSessions.get(token);
    if (!expiresAt || expiresAt < Date.now()) {
      adminSessions.delete(token);
      res.status(401).json({ error: 'Session expired. Sign in again.' });
      return;
    }
    next();
  }

  // REST API Endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'touch-grass' });
  });

  // Social Media OAuth 2.0 Endpoints (Discord, Twitch, GitHub)
  const BASE_OAUTH_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/',
  };

  const STATE_OAUTH_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/auth/callback',
  };

  app.get('/api/auth/providers', (_req, res) => {
    const list = (Object.keys(SOCIAL_PROVIDERS) as SocialProviderId[]).map((id) => {
      const creds = getProviderCredentials(id);
      return {
        id,
        label: creds.config.label,
        configured: creds.configured,
        callbackPath: `/auth/callback/${id}`,
        envVars: [creds.config.clientIdEnv, creds.config.clientSecretEnv],
      };
    });
    res.json({ providers: list });
  });

  app.get('/api/auth/url/:provider', (req, res) => {
    const provider = req.params.provider;
    if (!isSocialProvider(provider)) {
      res.status(400).json({ error: 'Unsupported social login provider.' });
      return;
    }
    const { config, clientId, configured } = getProviderCredentials(provider);
    if (!configured) {
      res.status(400).json({
        error: `${config.label} OAuth is not configured yet. Add ${config.clientIdEnv} and ${config.clientSecretEnv} in AI Studio Secrets.`,
      });
      return;
    }

    const { state, nonce } = createOAuthState(provider);
    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_OAUTH_COOKIE_OPTIONS,
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getRedirectUri(`/auth/callback/${provider}`),
      response_type: 'code',
      scope: config.scope,
      state,
    });
    res.json({ url: `${config.authorizeUrl}?${params.toString()}` });
  });

  app.get(['/auth/callback/:provider', '/auth/callback/:provider/'], async (req, res) => {
    const provider = req.params.provider;
    if (!isSocialProvider(provider)) {
      res.status(400).type('html').send(renderOAuthCallbackHtml(false, 'Unsupported provider'));
      return;
    }

    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_OAUTH_COOKIE_OPTIONS);

    if (error || !code || !consumeOAuthState(state, stateNonce, provider)) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, error || 'Invalid or expired OAuth state'));
      return;
    }

    const { config, clientId, clientSecret, configured } = getProviderCredentials(provider);
    if (!configured) {
      res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml(false, `${config.label} OAuth credentials missing`));
      return;
    }

    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      };
      const bodyParams = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: getRedirectUri(`/auth/callback/${provider}`),
      });

      const tokenResp = await fetch(config.tokenUrl, {
        method: 'POST',
        headers,
        body: bodyParams,
      });

      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        error?: string;
        error_description?: string;
      };
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
      }

      const profile = await fetchSocialUserProfile(provider, tokenData.access_token, clientId);
      const sessionId = crypto.randomBytes(32).toString('hex');
      saveSocialSession(sessionId, tokenData.access_token, profile);
      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...BASE_OAUTH_COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error(`OAuth callback error (${provider}):`, err);
      // Avoid 502/503/504 (intercepted by AI Studio proxy warmup)
      res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Token exchange failed'));
    }
  });

  app.get('/api/auth/status', (req, res) => {
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const profile = getSocialSession(sid);
    res.json({
      connected: Boolean(profile),
      user: profile,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    deleteSocialSession(sid);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_OAUTH_COOKIE_OPTIONS);
    res.json({ ok: true });
  });

  app.get('/api/host/me', async (req, res) => {
    res.json(hostSummary(await getHostAccount(req), getClientIp(req)));
  });

  // ---- A host's own questions, on their way from the phone to the TV -------
  const ownDrafts = new OwnDraftStore();
  const ownDraftLimiter = new DailyDeviceRateLimiter(500, 500);

  /** Answers with an error and returns true when a name or the questions contain a word we do not show. */
  function refuseOwnWords(own: OwnCategory | null, res: Response, eventName?: unknown): boolean {
    if ([own?.name, eventName].some((name) => typeof name === 'string' && isRudeName(name))) {
      res.status(400).json({ error: RUDE_NAME_MESSAGE });
      return true;
    }
    const word = own && findRudeWord(
      own.name,
      ...own.questions.flatMap((q) => [q.prompt, q.answer, ...q.wrong])
    );
    if (word) res.status(400).json({ error: `Please take out the word "${word}".` });
    return Boolean(word);
  }

  app.use('/api/own-questions/:id', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (OWN_DRAFT_ID.test(req.params.id)) next();
    else res.status(404).json({ error: 'This link is not complete. Scan the code on the TV again.' });
  });

  app.get('/api/own-questions/:id', (req, res) => {
    res.json(ownDrafts.get(req.params.id));
  });

  app.put('/api/own-questions/:id', (req, res) => {
    const own = normalizeOwnCategory(req.body?.category);
    if (refuseOwnWords(own, res)) return;
    const ip = getClientIp(req);
    if (!ownDraftLimiter.checkAndRecord(undefined, ip).allowed) {
      res.status(429).json({ error: 'Too many changes today. Try again tomorrow.' });
      return;
    }
    res.json(ownDrafts.put(req.params.id, own));
  });

  // ---- Saved events -------------------------------------------------------
  // Only offered when the database is connected. Without it an account's events would be lost
  // at the next restart, so the browser keeps them on the device instead.
  async function eventsAccount(req: Request, res: Response): Promise<HostAccount | null> {
    const account = await getHostAccount(req);
    if (!account) res.status(401).json({ error: 'Sign in to keep events with your account.' });
    else if (!engine.getPersistenceStatus().connected) {
      res.status(503).json({ error: 'Accounts cannot store events right now.' });
    } else return account;
    return null;
  }

  app.get('/api/host/events', async (req, res) => {
    const account = await eventsAccount(req, res);
    if (account) res.json({ events: hostAccounts.listEvents(account.id) });
  });

  app.post('/api/host/events', async (req, res) => {
    const account = await eventsAccount(req, res);
    if (!account) return;
    const event = normalizeSavedEvent(req.body);
    if (!event) {
      res.status(400).json({ error: 'That event needs a name and at least one category.' });
      return;
    }
    if (refuseOwnWords(event.own ?? null, res, event.name)) return;
    if (!hostAccounts.saveEvent(account.id, event)) {
      res.status(409).json({ error: 'Too many saved events. Delete one first.' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/host/events/:id', async (req, res) => {
    const account = await eventsAccount(req, res);
    if (!account) return;
    hostAccounts.deleteEvent(account.id, req.params.id);
    res.json({ ok: true });
  });

  // ---- M-Pesa passes ----------------------------------------------------
  const payStartLimiter = new DailyDeviceRateLimiter(10, 15);

  /** What the host's screen may see about one of their payments. */
  function paymentView(record: PaymentRecord) {
    return {
      id: record.id,
      kind: record.kind,
      label: PASS_LABELS[record.kind],
      amount: record.amount,
      status: record.status,
      phoneMasked: record.phoneMasked,
      receipt: record.status === 'paid' ? record.receipt ?? null : null,
      message:
        record.status === 'pending'
          ? 'Check your phone and enter your M-Pesa PIN.'
          : record.resultDesc ?? (record.status === 'paid' ? paymentResultMessage(0) : paymentResultMessage(-1)),
    };
  }

  app.get('/api/payments/options', (_req, res) => {
    if (!payments) {
      res.json({ enabled: false });
      return;
    }
    res.json({
      enabled: true,
      currency: 'KES',
      passes: (['night', 'month'] as const).map((kind) => ({
        kind,
        label: PASS_LABELS[kind],
        amount: payments.prices[kind],
      })),
    });
  });

  app.post('/api/payments/mpesa/stk', async (req, res) => {
    if (!payments) {
      res.status(503).json({ error: 'M-Pesa payments are not switched on yet.' });
      return;
    }
    const account = await getHostAccount(req);
    if (!account) {
      res.status(401).json({ error: 'Sign in first, so the pass is saved to your account.' });
      return;
    }
    const kind = req.body?.kind;
    if (!isPassKind(kind)) {
      res.status(400).json({ error: 'Choose a pass: night or month.' });
      return;
    }
    if (!payStartLimiter.checkAndRecord(`acct:${account.id}`, getClientIp(req)).allowed) {
      res.status(429).json({ error: 'Too many payment attempts today. Please try again tomorrow.' });
      return;
    }
    const phone = typeof req.body?.phone === 'string' ? req.body.phone : '';
    try {
      const record = await payments.start(account.id, kind, phone);
      res.json({ payment: paymentView(record) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'M-Pesa could not send the prompt right now.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/payments/mpesa/:id', async (req, res) => {
    if (!payments) {
      res.status(503).json({ error: 'M-Pesa payments are not switched on yet.' });
      return;
    }
    const account = await getHostAccount(req);
    const record = payments.get(req.params.id);
    if (!account || !record || record.accountId !== account.id) {
      res.status(404).json({ error: 'Payment not found.' });
      return;
    }
    const latest = (await payments.refresh(record.id)) ?? record;
    const fresh = hostAccounts.get(account.id) ?? account;
    res.json({ payment: paymentView(latest), host: hostSummary(fresh, getClientIp(req)) });
  });

  // Safaricom sends the result here. The secret in the address keeps strangers out,
  // and the payment is still checked with Safaricom before any pass is given.
  app.post('/api/payments/mpesa/callback/:token', async (req, res) => {
    if (!payments || !mpesaConfig || !callbackTokenMatches(req.params.token, mpesaConfig.callbackToken)) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    try {
      await payments.handleCallback(req.body);
    } catch (err) {
      console.error('[payments] callback failed', err instanceof Error ? err.message : err);
    }
    // Safaricom only needs to know we received it.
    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  });

  app.post('/api/rooms', (req, res) => {
    const { mode, occasion, energy, difficulty, languageMix, musicTheme, musicEra, packId, formats, eventName, totalRounds, onPhones } =
      req.body ?? {};
    const own = normalizeOwnCategory(req.body?.own);
    if (refuseOwnWords(own, res, eventName)) return;
    const group = req.body?.group ? groups.kept(req.body.group.id, req.body.group.key) : null;
    if (req.body?.group && !group) {
      res.status(400).json({ error: 'This device cannot start a Ranked night for that group.' });
      return;
    }
    const room = engine.createRoom({
      mode,
      occasion,
      energy,
      difficulty,
      languageMix,
      musicTheme,
      musicEra,
      packId,
      formats,
      own,
      eventName,
      totalRounds,
      onPhones,
      group,
    });
    res.status(201).json(room);
  });

  app.get('/api/rooms/:code', (req, res) => {
    const summary = engine.getRoomSummary(req.params.code);
    if (!summary) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json(summary);
  });

  // Group boards. The key travels in a header, so it never ends up in an address or a log of addresses.
  const groupKey = (req: Request) => req.get('x-group-key');
  const noGroup = (res: Response) => res.status(404).json({ error: 'There is no group at this link. It may have been deleted.' });

  app.get('/api/groups', (_req, res) => {
    res.json(groups.board());
  });

  app.post('/api/groups', (req, res) => {
    const ip = getClientIp(req);
    if (!groupIpRateLimiter.checkAndRecord(undefined, ip).allowed) {
      res.status(429).json({ error: 'Too many new groups today. Try again tomorrow.' });
      return;
    }
    const made = groups.create(req.body?.name);
    res.status('error' in made ? 400 : 201).json(made);
  });

  app.get('/api/groups/:id', (req, res) => {
    const view = groups.view(req.params.id, groupKey(req));
    if (view) res.json(view);
    else noGroup(res);
  });

  app.post('/api/groups/:id/public', (req, res) => {
    const group = groups.kept(req.params.id, groupKey(req));
    if (!group) return void noGroup(res);
    groups.setPublic(group, req.body?.wanted === true);
    res.json(groups.view(group.id, groupKey(req)));
  });

  app.delete('/api/groups/:id', (req, res) => {
    const group = groups.kept(req.params.id, groupKey(req));
    if (!group) return void noGroup(res);
    groups.remove(group.id);
    res.json({ ok: true });
  });

  app.post('/api/groups/:id/report', (req, res) => {
    const allowed = groupReportRateLimiter.checkAndRecord(undefined, getClientIp(req)).allowed;
    if (!allowed) return void res.status(429).json({ error: 'Too many reports today. Try again tomorrow.' });
    if (!groups.report(req.params.id)) return void noGroup(res);
    res.json({ ok: true });
  });

  // Games that run on one device. Each answer holds one game's questions, scrambled.
  app.post('/api/deal', (req, res) => {
    const questions = dealLimiter.checkAndRecord(undefined, getClientIp(req)).allowed
      ? dealOnePhone(req.body, engine.liveContent())
      : [];
    if (!questions) return void res.status(400).json({ error: 'Unknown game.' });
    if (questions.length === 0) return void res.status(429).json({ error: 'Too many games today. Try again tomorrow.' });
    res.json({ sealed: seal(questions) });
  });

  // For installed games, so that they can be played without internet.
  app.get('/api/offline-set', (req, res) => {
    if (!offlineSetLimiter.checkAndRecord(undefined, getClientIp(req)).allowed) {
      return void res.status(429).json({ error: 'Try again tomorrow.' });
    }
    res.set('Cache-Control', 'no-store').json({ sealed: seal(offlineSet()) });
  });

  app.post('/api/daily', (req, res) => {
    const turn = dailyTurn(req.body?.day, req.body?.picks);
    if (!turn) return void res.status(400).json({ error: 'That quiz is not open.' });
    res.json(turn);
  });

  app.get('/api/question-counts', (_req, res) => {
    res.json(questionCounts());
  });

  app.get('/api/community-riddles', (_req, res) => {
    res.json({ riddles: engine.listRiddleCredits() });
  });

  // The weekly board for single players. As with groups, the key travels in a header.
  const playerKey = (req: Request) => req.get('x-player-key');
  const weeklyFor = (req: Request, id: unknown = req.query['id'], key: unknown = playerKey(req)) => ({
    ...weekly.board(req.query['league'], id, key),
    today: weekly.countsFor(req.query['day']),
  });
  const noPlayer = (res: Response) => res.status(404).json({ error: 'That entry is not on this week\u2019s board.' });

  app.get('/api/weekly', (req, res) => {
    res.json(weeklyFor(req));
  });

  app.post('/api/weekly', (req, res) => {
    if (req.body?.adult !== true) {
      return void res.status(400).json({ error: 'The board is for people aged 18 or over.' });
    }
    if (!weeklyJoinLimiter.checkAndRecord(undefined, getClientIp(req)).allowed) {
      return void res.status(429).json({ error: 'Too many nicknames were tried today. Try again tomorrow.' });
    }
    const made = weekly.join(req.body.name, req.body.results);
    if ('error' in made) return void res.status(400).json(made);
    res.status(201).json({ ...made, board: weeklyFor(req, made.id, made.key) });
  });

  app.post('/api/weekly/:id/results', (req, res) => {
    const player = weekly.owned(req.params.id, playerKey(req));
    if (!player) return void noPlayer(res);
    weekly.addResults(player, req.body?.results);
    res.json(weeklyFor(req, player.id));
  });

  app.delete('/api/weekly/:id', (req, res) => {
    const player = weekly.owned(req.params.id, playerKey(req));
    if (!player) return void noPlayer(res);
    weekly.remove(player.id);
    res.json(weeklyFor(req, null));
  });

  app.post('/api/weekly/:id/report', (req, res) => {
    const ip = getClientIp(req);
    if (!nicknameReportLimiter.checkAndRecord(undefined, ip).allowed) {
      return void res.status(429).json({ error: 'Too many reports today. Try again tomorrow.' });
    }
    if (!weekly.report(req.params.id, ip)) return void noPlayer(res);
    res.json({ ok: true });
  });

  // Every finished daily quiz, on the board or not: one more in the day's totals, and nothing about who.
  app.post('/api/daily-totals', (req, res) => {
    const ok = dayTotalsLimiter.checkAndRecord(undefined, getClientIp(req)).allowed && weekly.countDay(req.body);
    res.json({ ok, today: weekly.countsFor(req.body?.day) });
  });

  // Needs an account. The account is only checked, and counted in memory for the daily limit; it is not saved with the riddle.
  app.post('/api/community-riddles', async (req, res) => {
    const sender = await getSignedIn(req);
    if (!sender) {
      res.status(401).json({ error: 'Please sign in to send a riddle. If you were signed in, sign in again.' });
      return;
    }
    const {
      riddle,
      answer,
      culturalNote,
      authorName,
      county,
      contact,
      originCommunity,
      sourceTeacher,
      consentConfirmed,
      deviceId,
    } = req.body ?? {};

    if (!riddle || !answer || String(riddle).trim().length < 5 || String(answer).trim().length < 1) {
      res.status(400).json({ error: 'Please enter both a riddle and its answer.' });
      return;
    }

    if (consentConfirmed !== true) {
      res.status(400).json({
        error: 'Please tick the consent box confirming the riddle is traditional or your own.',
      });
      return;
    }

    const contactCheck = validateContributorContact(String(contact ?? ''));
    if (!contactCheck.valid) {
      res.status(400).json({
        error:
          'Please provide a valid Kenyan phone number in +254 format (e.g. +254712345678) or an email address for private verification.',
      });
      return;
    }

    const cleanRiddle = String(riddle).trim().slice(0, 220);
    const cleanAnswer = String(answer).trim().slice(0, 100);
    const cleanNote = String(culturalNote || '').trim().slice(0, 220);
    const cleanAuthor = String(authorName || 'Guest').trim().slice(0, 30);
    const cleanCounty = String(county || 'Kenya').trim().slice(0, 30);
    const rawOrigin = typeof originCommunity === 'string' ? originCommunity.trim() : '';
    const cleanOrigin = RIDDLE_ORIGIN_OPTIONS.includes(rawOrigin as (typeof RIDDLE_ORIGIN_OPTIONS)[number])
      ? rawOrigin
      : undefined;
    const cleanSourceTeacher = String(sourceTeacher || '').trim().slice(0, 120);

    if (
      isRudeName(cleanAuthor) ||
      findRudeWord(
        cleanRiddle,
        cleanAnswer,
        cleanNote,
        cleanCounty,
        cleanSourceTeacher
      )
    ) {
      res.status(400).json({
        error: 'Please keep community riddles respectful and free of profanity.',
      });
      return;
    }

    const rate = riddleRateLimiter.checkAndRecord(
      crypto.createHash('sha256').update(hostAccountIdFor(sender)).digest('hex'),
      req.ip || 'unknown'
    );
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Daily limit reached: max 3 riddles per account per day.',
      });
      return;
    }

    const resolvedDeviceId =
      typeof deviceId === 'string' && deviceId.trim()
        ? deviceId.trim().slice(0, 64)
        : (req.ip || 'unknown').slice(0, 64);

    const result = engine.submitCommunityRiddle({
      riddle: cleanRiddle,
      answer: cleanAnswer,
      culturalNote: cleanNote,
      authorName: cleanAuthor,
      county: cleanCounty,
      deviceId: resolvedDeviceId,
      normalizedContact: contactCheck.normalized,
      originCommunity: cleanOrigin,
      sourceTeacher: cleanSourceTeacher || undefined,
      consentConfirmed: true,
      consentTimestamp: Date.now(),
    });

    // Silently block banned contributors with a normal 201 response (do not queue or expose ban)
    res.status(201).json({
      riddle: result.blocked ? undefined : result.riddle,
      remainingToday: rate.remaining,
      message: 'Submitted for review! Approved riddles appear on the landing page and in live rooms.',
    });
  });

  app.post('/api/ai/generate-round', async (req, res) => {
    const { roomCode, hostSecret, topic, mode, occasion, energy, languageMix, format, count } = req.body ?? {};
    if (!roomCode || typeof roomCode !== 'string' || !hostSecret || typeof hostSecret !== 'string') {
      res.status(401).json({ error: 'Valid roomCode and hostSecret are required.' });
      return;
    }
    if (!topic || typeof topic !== 'string' || topic.trim().length < 2) {
      res.status(400).json({ error: 'Enter a topic or vibe for the AI round.' });
      return;
    }
    const cleanTopic = topic.trim().slice(0, 80);

    const ip = getClientIp(req);
    const account = await getHostAccount(req);
    const tier = aiTierFor(account);
    const allowanceId = allowanceKey(account?.id ?? null, ip);
    const allowance = aiAllowance.status(allowanceId, tier);
    if (allowance.remaining <= 0) {
      res.status(429).json({ error: aiLimitMessage(tier), reason: 'daily_ai_limit', ai: allowance });
      return;
    }

    const ipQuota = aiIpRateLimiter.checkAndRecord(ip, ip);
    if (!ipQuota.allowed) {
      res.status(429).json({
        error: 'Daily limit reached: max 20 AI generations per IP per day.',
      });
      return;
    }

    const roomAuth = engine.checkAndRecordRoomAiGeneration(roomCode, hostSecret);
    if (!roomAuth.ok) {
      res.status(roomAuth.status).json({ error: roomAuth.error });
      return;
    }

    // Everything above runs without pausing, so this reservation cannot be beaten by a second click.
    const reserved = aiAllowance.reserve(allowanceId, tier);

    try {
      const prompts = await generateCustomAiRound({
        topic: cleanTopic,
        mode: mode ?? 'squad',
        occasion: occasion ?? 'squad',
        energy: energy ?? 'lit',
        languageMix: normalizeLanguageMix(languageMix),
        format: format ?? 'mixed',
        count: typeof count === 'number' ? count : 4,
      });

      // Return draft prompts only; never add to TV/room until host approves
      if (!res.headersSent) {
        res.json({ prompts, ai: reserved.status });
      }
    } catch (err) {
      // The host got nothing, so the round goes back into today's allowance.
      aiAllowance.refund(allowanceId);
      if (res.headersSent) return;
      const status = err instanceof AiGenerationTimeoutError ? 504 : 500;
      const message = err instanceof Error ? err.message : 'Failed to generate AI round.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/rooms/:code/ai-prompts', (req, res) => {
    const { hostSecret, prompts } = req.body ?? {};
    if (!hostSecret || typeof hostSecret !== 'string') {
      res.status(401).json({ error: 'Host authorization required.' });
      return;
    }
    if (!Array.isArray(prompts) || prompts.length === 0) {
      res.status(400).json({ error: 'Select at least one prompt to approve.' });
      return;
    }
    const result = engine.approveAiPromptsForRoom(req.params.code, hostSecret, prompts);
    if (!result.ok) {
      res.status(result.error === 'Room not found.' ? 404 : 403).json({ error: result.error });
      return;
    }
    res.json({ ok: true, count: result.count });
  });

  app.post('/api/reports', (req, res) => {
    const ip = getClientIp(req);
    const rate = reportIpRateLimiter.checkAndRecord(ip, ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Daily report limit reached (max 10 reports per IP per day).',
      });
      return;
    }

    const { questionId, format, promptText, reason, source, roomCode } = req.body ?? {};
    if (!questionId || !reason || String(reason).trim().length < 2) {
      res.status(400).json({ error: 'Please choose or enter a reason for reporting.' });
      return;
    }
    const record = engine.submitQuestionReport({
      questionId: String(questionId),
      format: String(format || 'unknown'),
      promptText: String(promptText || ''),
      reason: String(reason).trim(),
      source: source === 'pass_and_play' || source === 'phone' ? source : 'tv_host',
      roomCode: typeof roomCode === 'string' ? roomCode : undefined,
    });
    res.status(201).json({ report: record });
  });

  // Admin moderation & report review routes
  app.get('/api/admin/status', (_req, res) => {
    const persistence = engine.getPersistenceStatus();
    res.json({
      envConfigured: Boolean(getEnvAdminPassword()),
      persistence: {
        connected: persistence.connected,
        mode: persistence.mode,
      },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!getEnvAdminPassword()) {
      res.status(403).json({ error: 'Admin is disabled until ADMIN_PASSWORD is configured.' });
      return;
    }

    const ip = getClientIp(req);
    const now = Date.now();
    const record = adminLoginFailures.get(ip);
    if (record && record.lockedUntil > now) {
      const waitMin = Math.max(1, Math.ceil((record.lockedUntil - now) / 60_000));
      res.status(429).json({
        error: `Too many failed login attempts. Try again in ${waitMin} minute(s).`,
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminPassword(password)) {
      const prevCount = record && record.lockedUntil <= now ? record.count : 0;
      const nextCount = prevCount + 1;
      if (nextCount >= 5) {
        adminLoginFailures.set(ip, { count: 0, lockedUntil: now + 15 * 60 * 1000 });
        res.status(429).json({
          error: 'Too many failed login attempts. Locked out for 15 minutes.',
        });
        return;
      }
      adminLoginFailures.set(ip, { count: nextCount, lockedUntil: 0 });
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    adminLoginFailures.delete(ip);
    res.json({ token: issueAdminToken() });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) adminSessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const persistence = engine.getPersistenceStatus();
    res.json({
      riddles: engine.listAllCommunityRiddlesForAdmin(),
      reports: engine.listQuestionReports(),
      persistence: {
        connected: persistence.connected,
        mode: persistence.mode,
      },
    });
  });

  app.post('/api/admin/riddles/:id/approve', requireAdmin, (req, res) => {
    const updated = engine.moderateCommunityRiddle(req.params.id, 'approved');
    if (!updated) {
      res.status(404).json({ error: 'Riddle not found.' });
      return;
    }
    res.json({ riddle: updated });
  });

  app.post('/api/admin/riddles/:id/reject', requireAdmin, (req, res) => {
    const updated = engine.moderateCommunityRiddle(req.params.id, 'rejected');
    if (!updated) {
      res.status(404).json({ error: 'Riddle not found.' });
      return;
    }
    res.json({ riddle: updated });
  });

  app.post('/api/admin/reports/:id/resolve', requireAdmin, (req, res) => {
    const updated = engine.resolveQuestionReport(req.params.id);
    if (!updated) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    res.json({ report: updated });
  });

  app.post('/api/admin/contributors/:id/notes', requireAdmin, (req, res) => {
    const { contactedVerified, internalNotes } = req.body ?? {};
    const updated = engine.updateContributorAdminDetails(req.params.id, {
      contactedVerified: typeof contactedVerified === 'boolean' ? contactedVerified : undefined,
      internalNotes: typeof internalNotes === 'string' ? internalNotes : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Contributor not found.' });
      return;
    }
    res.json({ contributor: updated });
  });

  app.post('/api/admin/contributors/:id/ban', requireAdmin, (req, res) => {
    const banned = req.body?.banned !== false;
    const updated = engine.setContributorBanned(req.params.id, banned);
    if (!updated) {
      res.status(404).json({ error: 'Contributor not found.' });
      return;
    }
    res.json({ contributor: updated });
  });

  // What the game has learned about its questions. Totals only, nothing about players.
  app.get('/api/admin/question-ratings', requireAdmin, (_req, res) => {
    res.json(engine.getRatingsReport());
  });

  app.post('/api/admin/question-ratings/:id/checked', requireAdmin, (req, res) => {
    if (!engine.markQuestionChecked(req.params.id, req.body?.corrected === true)) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    res.json(engine.getRatingsReport());
  });

  // Nicknames on this week's board. They appear straight away, so this is where a bad one is taken down.
  app.get('/api/admin/weekly', requireAdmin, (_req, res) => {
    res.json({ players: weekly.forAdmin() });
  });

  app.post('/api/admin/weekly/:id/:action', requireAdmin, (req, res) => {
    const { id, action } = req.params;
    const done = (action === 'fine' || action === 'remove') && weekly.decide(id, action === 'fine');
    if (!done) return void res.status(404).json({ error: 'Player not found.' });
    res.json({ players: weekly.forAdmin() });
  });

  // Names that groups want on the public board. Nothing is public until somebody approves it here.
  app.get('/api/admin/groups', requireAdmin, (_req, res) => {
    res.json({ groups: groups.forAdmin() });
  });

  app.post('/api/admin/groups/:id/:action', requireAdmin, (req, res) => {
    const { id, action } = req.params;
    const done = action === 'delete' ? groups.remove(id) : (action === 'approve' || action === 'refuse') && groups.decide(id, action === 'approve');
    if (!done) return void res.status(404).json({ error: 'Group not found.' });
    res.json({ groups: groups.forAdmin() });
  });

  // Host accounts: see who hosts, and give passes by hand until M-Pesa payments arrive.
  app.get('/api/admin/host-accounts', requireAdmin, (_req, res) => {
    const now = Date.now();
    res.json({
      accounts: hostAccounts.list().map((a) => {
        const pass = activePass(a, now);
        return {
          id: a.id,
          provider: a.provider,
          displayName: a.displayName,
          email: a.email,
          createdAt: a.createdAt,
          lastSeenAt: a.lastSeenAt,
          activePass: pass ? { kind: pass.kind, label: PASS_LABELS[pass.kind], expiresAt: pass.expiresAt } : null,
          // Includes passes queued to start after the current one ends.
          passTimeEndsAt: a.passes.reduce((max, p) => Math.max(max, p.expiresAt), 0) || null,
        };
      }),
    });
  });

  app.post('/api/admin/host-accounts/:id/passes', requireAdmin, (req, res) => {
    const kind = req.body?.kind;
    if (!isPassKind(kind)) {
      res.status(400).json({ error: 'Choose a pass: night or month.' });
      return;
    }
    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : undefined;
    const updated = hostAccounts.grantPass(req.params.id, kind, 'admin', note);
    if (!updated) {
      res.status(404).json({ error: 'Host account not found.' });
      return;
    }
    const pass = activePass(updated);
    res.json({
      ok: true,
      activePass: pass ? { kind: pass.kind, label: PASS_LABELS[pass.kind], expiresAt: pass.expiresAt } : null,
    });
  });

  app.get('/api/admin/payments', requireAdmin, (_req, res) => {
    if (!payments) {
      res.json({ enabled: false, payments: [] });
      return;
    }
    res.json({
      enabled: true,
      environment: mpesaConfig?.environment,
      payments: payments.list().map((p) => ({
        ...p,
        label: PASS_LABELS[p.kind],
        hostName: hostAccounts.get(p.accountId)?.displayName ?? null,
      })),
    });
  });

  app.get('/api/admin/question-bank', requireAdmin, (_req, res) => {
    res.json({
      sample: getPackPrompts('all_star').slice(0, 24),
      packSizes: Object.fromEntries(CURATED_PACKS.map((p) => [p.id, getPackPrompts(p.id).length])),
    });
  });

  app.get('/api/admin/content', requireAdmin, (_req, res) => {
    res.json(engine.listAdminContent());
  });

  app.patch('/api/admin/content/songs/:id', requireAdmin, (req, res) => {
    const updated = engine.updateSongAdmin(req.params.id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Song not found.' });
      return;
    }
    res.json({ song: updated });
  });

  app.patch('/api/admin/content/county-facts/:id', requireAdmin, (req, res) => {
    const updated = engine.updateCountyFactAdmin(req.params.id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'County fact not found.' });
      return;
    }
    res.json({ countyFact: updated });
  });

  app.post('/api/admin/content/county-facts/approve-high-confidence', requireAdmin, (_req, res) => {
    const result = engine.approveAllHighConfidenceCountyFacts();
    res.json(result);
  });

  const server = http.createServer(app);
  // A device that has shown every question sends a list of about 16 KB.
  const wss = new WebSocketServer({ noServer: true, maxPayload: 48 * 1024 });
  const cupWss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
  const cupLinks = new CupLinks();
  // A phone sends the ids of the questions it has shown lately, which can be a long list.
  const duelWss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  const duels = new Duels();

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (process.env['APP_URL'] && !configuredAppUrl()) {
    console.warn('[config] APP_URL is not a web address, so it is ignored. Example: https://play.example.com');
  }
  const siteAddress = (req: express.Request) => {
    const host = req.get('host') ?? '';
    return !configuredAppUrl() && /^[a-z0-9.-]+(:\d+)?$/i.test(host)
      ? `${req.protocol}://${host}`
      : getExpectedOrigin();
  };
  app.get(DUEL_HOUR_CALENDAR_PATH, (req, res) => {
    res
      .set('Cache-Control', 'no-cache')
      .set('Content-Disposition', 'inline; filename="duel-hour.ics"')
      .type('text/calendar')
      .send(duelHourCalendar(Date.now(), `${siteAddress(req)}${DUEL_HOUR_PATH}`));
  });

  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server, path: '/__vite_hmr' },
        allowedHosts: true,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    // Landmark photos never change under the same name, so browsers may keep them for a week.
    app.use('/photos', express.static(path.join(distDir, 'photos'), { maxAge: '7d' }));
    app.use('/pictures', express.static(path.join(distDir, 'pictures'), { maxAge: '7d' }));
    app.use(express.static(distDir, { index: false }));
    // An unknown /api address must answer with an error the app can read, never the home page.
    app.use('/api', (_req, res) => {
      res.status(404).json({ error: 'Not found' });
    });
    // Real pages get the app shell. Any other address gets the same shell with a 404 status,
    // and the app then shows its "page not found" screen.
    const SPA_PATHS = /^\/(?:9pm|about|host|admin|privacy|terms|credits|local|daily|profile|events|groups(?:\/[^/]+)?|duel(?:\/[^/]+)?|brackets|reference|tile-reveal|(?:host|play|join|write|moderate)\/[^/]+)\/?$/;
    const shell = readFileSync(path.join(distDir, 'index.html'), 'utf8');
    app.get('/robots.txt', (req, res) => {
      res.type('text/plain').send(robotsTxt(siteAddress(req)));
    });
    app.get('/sitemap.xml', (req, res) => {
      res.type('application/xml').send(sitemapXml(siteAddress(req)));
    });
    app.get('/llms.txt', (req, res) => {
      res.type('text/plain').send(llmsTxt(siteAddress(req)));
    });
    app.get('*', (req, res) => {
      const known = req.path === '/' || SPA_PATHS.test(req.path);
      res
        .status(known ? 200 : 404)
        .set('Cache-Control', 'no-cache')
        .type('html')
        .send(withLinkPreview(shell, siteAddress(req), req.originalUrl, (code) => duels.hostName(code), known));
    });
  }

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (pathname === '/ws/cup') {
      cupWss.handleUpgrade(request, socket, head, (ws) => {
        cupWss.emit('connection', ws, request);
      });
    } else if (pathname === '/ws/duel') {
      duelWss.handleUpgrade(request, socket, head, (ws) => {
        duelWss.emit('connection', ws, request);
      });
    } else if (pathname !== '/__vite_hmr') {
      socket.destroy();
    }
  });

  // A phone that goes to sleep, out of range or flat closes nothing, so every connection is
  // asked for a sign of life. Without it the game keeps waiting for a player who is gone.
  const alive = new WeakSet<WebSocket>();
  wss.on('connection', (ws) => {
    alive.add(ws);
    ws.on('pong', () => alive.add(ws));
    ws.on('error', () => ws.terminate());
    ws.on('message', (data) => {
      engine.handleSocketMessage(ws, data.toString());
    });
    ws.on('close', (closeCode) => {
      engine.handleSocketClose(ws, closeCode);
    });
  });

  // The pub cup's moderator phone.
  cupWss.on('connection', (ws) => {
    alive.add(ws);
    ws.on('pong', () => alive.add(ws));
    ws.on('error', () => ws.terminate());
    ws.on('message', (data) => cupLinks.handleMessage(ws, data.toString()));
    ws.on('close', () => cupLinks.handleClose(ws));
  });

  // The two phones of a duel, and phones waiting to hear from a friend.
  duelWss.on('connection', (ws, request) => {
    // Behind the hosting proxy, the last address in the list is the one it saw.
    const address = String(request.headers['x-forwarded-for'] ?? '').split(',').pop()!.trim() || request.socket.remoteAddress || '';
    alive.add(ws);
    ws.on('pong', () => alive.add(ws));
    ws.on('error', () => ws.terminate());
    ws.on('message', (data) => duels.handleMessage(ws, data.toString(), address));
    ws.on('close', () => duels.handleClose(ws));
  });
  setInterval(() => {
    for (const ws of [...wss.clients, ...cupWss.clients, ...duelWss.clients]) {
      if (!alive.delete(ws)) ws.terminate();
      else ws.ping();
    }
  }, 10_000).unref();

  // A browser cannot see the check above, so phones and TVs also get a message at a steady pace.
  // When it stops coming, the page knows its connection is dead and opens a new one.
  setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.readyState === ws.OPEN) ws.send(HEARTBEAT);
    }
  }, HEARTBEAT_EVERY_MS).unref();

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`${BRAND_NAME} server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
