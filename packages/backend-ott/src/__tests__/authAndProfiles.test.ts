import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import {
  createStreamingOttAuthAndProfiles,
  type StreamingOttState,
} from '#ott/authAndProfiles';

describe('createStreamingOttAuthAndProfiles', () => {
  it('should manage password sign-in, device-code polling, token refresh, and resilient sign-out', async () => {
    const state: StreamingOttState = {
      accessToken: null,
      refreshToken: null,
      activeProfileId: null,
      currentUser: null,
    };
    let failRevoke = false;

    const request = createJsonHttpClient({
      origin: 'https://ott.local',
      maxRetries: 0,
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        const body: unknown = init?.body ? JSON.parse(init.body) : undefined;
        if (parsed.pathname === '/auth/v1/revoke' && failRevoke) {
          return { ok: false, status: 500, json: async () => ({ error: 'outage' }) };
        }
        let payload: unknown = {};
        if (parsed.pathname === '/auth/v1/device/code') {
          payload = {
            user_code: 'WXYZ',
            device_code: 'dev-42',
            verification_uri: 'https://ott.local/link',
            expires_in: 180,
          };
        } else if (parsed.pathname === '/auth/v1/token') {
          const grantType = body && typeof body === 'object' ? Reflect.get(body, 'grant_type') : undefined;
          payload = grantType === 'refresh_token'
            ? { access_token: 'tok-refreshed' }
            : { access_token: 'tok-1', refresh_token: 'ref-1', account_id: 'acct-99', subscription_tier: 'mega' };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const sut = createStreamingOttAuthAndProfiles({ request, state });
    assert.equal(sut.auth.getSession().authenticated, false);

    const signed = await sut.auth.signInWithPassword({ email: 'viewer@ott.local', password: 'pw' });
    assert.equal(signed.authenticated, true);
    assert.equal(signed.user.id, 'acct-99');
    assert.equal(signed.user.plan, 'mega');

    const refreshed = await sut.auth.refreshSession();
    assert.equal(refreshed.accessToken, 'tok-refreshed');

    const code = await sut.auth.initiateDeviceCode();
    assert.equal(code.code, 'WXYZ');
    assert.equal(code.expiresInSec, 180);

    const polled = await sut.auth.pollDeviceCode(code.deviceCode);
    assert.equal(polled.authenticated, true);

    failRevoke = true;
    const out = await sut.auth.signOut();
    assert.equal(out.authenticated, false);
    assert.equal(out.revokedUpstream, false);
    assert.equal(state.accessToken, null);
  });
});
