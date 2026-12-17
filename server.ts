import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { AiGenerationTimeoutError, generateCustomAiRound } from './src/server/aiGenerator.ts';
import { GameEngine, validateContributorContact } from './src/server/gameEngine.ts';
import { containsProfanity, DailyDeviceRateLimiter } from './src/server/moderation.ts';
import { normalizeLanguageMix, RIDDLE_ORIGIN_OPTIONS } from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const engine = new GameEngine();
  await Promise.race([
    engine.initPersistence(),
    new Promise<void>((resolve) => setTimeout(resolve, 8000)),
  ]);
  const riddleRateLimiter = new DailyDeviceRateLimiter(3, 15);
  const aiIpRateLimiter = new DailyDeviceRateLimiter(20, 20);
  const reportIpRateLimiter = new DailyDeviceRateLimiter(10, 10);
  const adminLoginFailures = new Map<string, { count: number; lockedUntil: number }>();
  const adminSessions = new Map<string, number>();

  function getClientIp(req: Request): string {
    return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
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

  app.get('/favicon.ico', (_req, res) => {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#13110f"/><path d="M18 46 L28 18 L34 38 L44 16 L48 46 Z" fill="#e09f3e"/></svg>'
    );
  });

  app.post('/api/rooms', (req, res) => {
    const { mode, occasion, energy, languageMix, musicTheme, musicEra, totalRounds } = req.body ?? {};
    const room = engine.createRoom({
      mode,
      occasion,
      energy,
      languageMix,
      musicTheme,
      musicEra,
      totalRounds,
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

  app.get('/api/content/catalog', (_req, res) => {
    res.json(engine.getPublicCatalogs());
  });

  app.get('/api/community-riddles', (_req, res) => {
    res.json({ riddles: engine.listCommunityRiddles() });
  });

  app.post('/api/community-riddles', (req, res) => {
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
      containsProfanity(
        cleanRiddle,
        cleanAnswer,
        cleanNote,
        cleanAuthor,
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
      typeof deviceId === 'string' ? deviceId : undefined,
      req.ip || 'unknown'
    );
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Daily limit reached: max 3 community riddle submissions per device per day.',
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
        res.json({ prompts });
      }
    } catch (err) {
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
      source: source === 'pass_and_play' ? 'pass_and_play' : 'tv_host',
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
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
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
    app.use(express.static(distDir));
    // An unknown /api address must answer with an error the app can read, never the home page.
    app.use('/api', (_req, res) => {
      res.status(404).json({ error: 'Not found' });
    });
    // Real pages get the app shell. Any other address gets the same shell with a 404 status,
    // and the app then shows its "page not found" screen.
    const SPA_PATHS = /^\/(?:admin|privacy|terms|credits|local|(?:host|play|join)\/[^/]+)\/?$/;
    app.get('*', (req, res) => {
      const known = req.path === '/' || SPA_PATHS.test(req.path);
      res.status(known ? 200 : 404).sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (pathname !== '/__vite_hmr') {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    ws.on('message', (data) => {
      engine.handleSocketMessage(ws, data.toString());
    });
    ws.on('close', () => {
      engine.handleSocketClose(ws);
    });
  });

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Touch Grass server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
