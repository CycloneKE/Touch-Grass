import { BRAND_NAME } from '../shared/brand.ts';
import crypto from 'node:crypto';

export type SocialProviderId = 'discord' | 'twitch' | 'github';

export interface SocialUserProfile {
  id: string;
  provider: SocialProviderId;
  displayName: string;
  email: string | null;
  handle: string | null;
  avatarUrl: string | null;
}

export interface SocialProviderConfig {
  id: SocialProviderId;
  label: string;
  authorizeUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  scope: string;
  clientIdEnv: string;
  clientSecretEnv: string;
}

export const SOCIAL_PROVIDERS: Record<SocialProviderId, SocialProviderConfig> = {
  discord: {
    id: 'discord',
    label: 'Discord',
    authorizeUrl: 'https://discord.com/api/oauth2/authorize',
    tokenUrl: 'https://discord.com/api/oauth2/token',
    userInfoUrl: 'https://discord.com/api/users/@me',
    scope: 'identify email',
    clientIdEnv: 'DISCORD_CLIENT_ID',
    clientSecretEnv: 'DISCORD_CLIENT_SECRET',
  },
  twitch: {
    id: 'twitch',
    label: 'Twitch',
    authorizeUrl: 'https://id.twitch.tv/oauth2/authorize',
    tokenUrl: 'https://id.twitch.tv/oauth2/token',
    userInfoUrl: 'https://api.twitch.tv/helix/users',
    scope: 'user:read:email',
    clientIdEnv: 'TWITCH_CLIENT_ID',
    clientSecretEnv: 'TWITCH_CLIENT_SECRET',
  },
  github: {
    id: 'github',
    label: 'GitHub',
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    userInfoUrl: 'https://api.github.com/user',
    scope: 'read:user user:email',
    clientIdEnv: 'GITHUB_CLIENT_ID',
    clientSecretEnv: 'GITHUB_CLIENT_SECRET',
  },
};

export function isSocialProvider(value: string | undefined): value is SocialProviderId {
  return value === 'discord' || value === 'twitch' || value === 'github';
}

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 5000;

interface PendingStateEntry {
  provider: SocialProviderId;
  nonceHash: string;
  expiresAt: number;
}

interface SessionEntry {
  accessToken: string;
  profile: SocialUserProfile;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, SessionEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

/** APP_URL as a full address, or null when it is missing or not a web address. "https://" may be left out. */
export function configuredAppUrl(): string | null {
  const raw = (process.env['APP_URL'] ?? '').trim().replace(/\/+$/, '');
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    // "MY_APP_URL" from the example file is not an address.
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    return url.href.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function getAppUrl(): string {
  return configuredAppUrl() ?? 'http://localhost:3000';
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  if (originHeader === getExpectedOrigin()) return true;
  // Allow local dev fallback if APP_URL is unset
  if (!process.env['APP_URL'] && originHeader === 'http://localhost:3000') return true;
  return false;
}

export function getRedirectUri(callbackPath: string): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(provider: SocialProviderId): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    provider,
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
  expectedProvider: SocialProviderId
): boolean {
  if (!incomingState || !cookieNonce) return false;
  const entry = pendingStates.get(incomingState);
  if (!entry) return false;
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return false;
  if (entry.provider !== expectedProvider) return false;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function saveSocialSession(
  sessionId: string,
  accessToken: string,
  profile: SocialUserProfile
): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, { accessToken, profile, expiresAt: now + SESSION_TTL_MS });
}

export function getSocialSession(sessionId: string | undefined): SocialUserProfile | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry.profile;
}

export function deleteSocialSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export function getProviderCredentials(provider: SocialProviderId): {
  config: SocialProviderConfig;
  clientId: string;
  clientSecret: string;
  configured: boolean;
} {
  const config = SOCIAL_PROVIDERS[provider];
  const clientId = (process.env[config.clientIdEnv] || '').trim();
  const clientSecret = (process.env[config.clientSecretEnv] || '').trim();
  return {
    config,
    clientId,
    clientSecret,
    configured: Boolean(clientId && clientSecret),
  };
}

export async function fetchSocialUserProfile(
  provider: SocialProviderId,
  accessToken: string,
  clientId?: string
): Promise<SocialUserProfile> {
  const { userInfoUrl } = SOCIAL_PROVIDERS[provider];
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/json',
    'User-Agent': 'TouchGrassPartyGame/1.0',
  };
  if (provider === 'twitch' && clientId) {
    headers['Client-Id'] = clientId;
  }

  const resp = await fetch(userInfoUrl, { headers });
  if (!resp.ok) {
    throw new Error(`Failed to fetch ${provider} profile (${resp.status})`);
  }
  const data = (await resp.json()) as Record<string, unknown>;

  if (provider === 'discord') {
    const id = String(data.id ?? '');
    const username = typeof data.username === 'string' ? data.username : 'Player';
    const globalName = typeof data.global_name === 'string' && data.global_name.trim()
      ? data.global_name.trim()
      : username;
    const avatarHash = typeof data.avatar === 'string' ? data.avatar : '';
    const avatarUrl =
      id && avatarHash
        ? `https://cdn.discordapp.com/avatars/${encodeURIComponent(id)}/${encodeURIComponent(avatarHash)}.png`
        : null;
    return {
      id,
      provider: 'discord',
      displayName: globalName.slice(0, 32),
      email: typeof data.email === 'string' ? data.email : null,
      handle: `@${username}`,
      avatarUrl,
    };
  }

  if (provider === 'twitch') {
    const rows = Array.isArray(data.data) ? (data.data as Array<Record<string, unknown>>) : [];
    const user = rows[0] ?? {};
    const id = String(user.id ?? '');
    const login = typeof user.login === 'string' ? user.login : 'player';
    const displayName =
      typeof user.display_name === 'string' && user.display_name.trim()
        ? user.display_name.trim()
        : login;
    return {
      id,
      provider: 'twitch',
      displayName: displayName.slice(0, 32),
      email: typeof user.email === 'string' ? user.email : null,
      handle: `@${login}`,
      avatarUrl: typeof user.profile_image_url === 'string' ? user.profile_image_url : null,
    };
  }

  // GitHub
  const id = String(data.id ?? '');
  const login = typeof data.login === 'string' ? data.login : 'Player';
  const name =
    typeof data.name === 'string' && data.name.trim() ? data.name.trim() : login;
  let email = typeof data.email === 'string' ? data.email : null;

  if (!email) {
    try {
      const emailsResp = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'TouchGrassPartyGame/1.0',
        },
      });
      if (emailsResp.ok) {
        const list = (await emailsResp.json()) as Array<{
          email?: string;
          primary?: boolean;
          verified?: boolean;
        }>;
        const primary = list.find((item) => item.primary && item.verified) ?? list[0];
        if (primary?.email) email = primary.email;
      }
    } catch {
      // Optional secondary email lookup
    }
  }

  return {
    id,
    provider: 'github',
    displayName: name.slice(0, 32),
    email,
    handle: `@${login}`,
    avatarUrl: typeof data.avatar_url === 'string' ? data.avatar_url : null,
  };
}

export function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Authentication successful. This window will close automatically.'
    : 'Authentication failed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>${BRAND_NAME} sign-in</title></head>
  <body style="background:#0b1a2e;color:#ffffff;font-family:Archivo,system-ui,sans-serif;padding:2rem;text-align:center;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
