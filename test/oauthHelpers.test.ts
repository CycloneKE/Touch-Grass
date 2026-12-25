import assert from 'node:assert/strict';
import {
  consumeOAuthState,
  createOAuthState,
  deleteSocialSession,
  getRedirectUri,
  getSocialSession,
  configuredAppUrl,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSocialSession,
} from '../src/server/oauthHelpers.ts';

// 1. State creation & single-use validation bound to provider and nonce
{
  const { state, nonce } = createOAuthState('discord');
  assert.equal(consumeOAuthState(state, 'wrong-nonce', 'discord'), false, 'Reject mismatched nonce');
  // Because consumeOAuthState is single-use, failed verification above consumed it
  assert.equal(consumeOAuthState(state, nonce, 'discord'), false, 'State cannot be reused after attempt');

  const fresh = createOAuthState('github');
  assert.equal(consumeOAuthState(fresh.state, fresh.nonce, 'twitch'), false, 'Reject cross-provider state');
  const fresh2 = createOAuthState('twitch');
  assert.equal(consumeOAuthState(fresh2.state, fresh2.nonce, 'twitch'), true, 'Accept valid provider + nonce');
  assert.equal(consumeOAuthState(fresh2.state, fresh2.nonce, 'twitch'), false, 'Reject replay of consumed state');
}

// 2. Session storage save/get/delete
{
  const sid = 'test-session-id';
  saveSocialSession(sid, 'secret-token', {
    id: '123',
    provider: 'twitch',
    displayName: 'Amina',
    email: 'amina@example.com',
    handle: '@amina',
    avatarUrl: null,
  });
  const loaded = getSocialSession(sid);
  assert.ok(loaded);
  assert.equal(loaded.displayName, 'Amina');
  assert.equal(loaded.provider, 'twitch');
  deleteSocialSession(sid);
  assert.equal(getSocialSession(sid), null);
}

// 3. APP_URL redirect URI & Origin check
{
  const prevAppUrl = process.env['APP_URL'];
  process.env['APP_URL'] = 'https://ais-dev-example.run.app/';
  assert.equal(
    getRedirectUri('/auth/callback/discord'),
    'https://ais-dev-example.run.app/auth/callback/discord'
  );
  assert.equal(isAllowedRequestOrigin('https://ais-dev-example.run.app'), true);
  assert.equal(isAllowedRequestOrigin('https://evil.example.com'), false);
  assert.equal(isAllowedRequestOrigin(undefined), false);
  // A wrong APP_URL once took every page down, so it must never throw.
  process.env['APP_URL'] = ' play.example.com/ ';
  assert.equal(configuredAppUrl(), 'https://play.example.com');
  assert.equal(isAllowedRequestOrigin('https://play.example.com'), true);
  for (const wrong of ['MY_APP_URL', 'https://', '///', 'not an address']) {
    process.env['APP_URL'] = wrong;
    assert.equal(configuredAppUrl(), null, wrong);
    assert.equal(getRedirectUri('/x'), 'http://localhost:3000/x');
  }
  if (prevAppUrl === undefined) delete process.env['APP_URL'];
  else process.env['APP_URL'] = prevAppUrl;
}

// 4. Callback HTML safely escapes '<' in error messages
{
  const html = renderOAuthCallbackHtml(false, '<script>alert(1)</script>');
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('\\u003cscript>alert(1)\\u003c/script>'), true);
}

console.log('oauthHelpers.test.ts passed');
