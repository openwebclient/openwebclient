import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FetchLike } from '@openwebclient/backend-contract/httpClient';
import { createStreamingOttBackendAdapter } from '#ott/index';

function makeHeaders(entries: Record<string, string> = {}): { get(name: string): string | null } {
  return {
    get: (name: string) => entries[name] ?? entries[name.toLowerCase()] ?? null,
  };
}

describe('createStreamingOttBackendAdapter', () => {
  it('should advertise OTT capabilities and execute OAuth password, device code, and 401 auto-refresh flows', async () => {
    let protectedCalls = 0;
    const calls: Array<{ method: string; path: string; body: Record<string, unknown> | undefined }> = [];

    const fetchImpl: FetchLike = async (url, init = {}) => {
      const parsed = new URL(url);
      const body: unknown = init.body ? JSON.parse(init.body) : undefined;
      const bodyRec = body && typeof body === 'object' ? body : undefined;
      const grantType = bodyRec ? Reflect.get(bodyRec, 'grant_type') : undefined;
      calls.push({ method: init.method || 'GET', path: parsed.pathname, body: undefined });

      let status = 200;
      let payload: unknown = { ok: true };
      if (parsed.pathname === '/auth/v1/token' && grantType === 'password') {
        payload = { access_token: 'expired-tok', refresh_token: 'ref-1', account_id: 'acc-7', subscription_tier: 'ultra' };
      } else if (parsed.pathname === '/auth/v1/token' && grantType === 'refresh_token') {
        payload = { access_token: 'fresh-tok' };
      } else if (parsed.pathname === '/auth/v1/device/code') {
        payload = { user_code: 'ABCD', device_code: 'dc-1', verification_uri: 'https://ott.example/activate', expires_in: 300 };
      } else if (parsed.pathname === '/auth/v1/token' && grantType === 'device_code') {
        payload = { access_token: 'dc-tok', refresh_token: 'dc-ref', account_id: 'acc-8' };
      } else if (parsed.pathname === '/accounts/v1/me/multiprofiles' && (init.method || 'GET') === 'GET') {
        protectedCalls += 1;
        if (protectedCalls === 1) {
          status = 401;
          payload = { error: 'expired' };
        } else {
          payload = { profiles: [{ id: 'p-1', name: 'Main' }] };
        }
      }

      return {
        ok: status >= 200 && status < 300,
        status,
        headers: makeHeaders({ 'content-type': 'application/json' }),
        json: async () => payload,
      };
    };

    const ott = createStreamingOttBackendAdapter({ baseUrl: 'https://ott.example/', fetchImpl });
    assert.equal(ott.capabilities.dvrTimers, false);
    assert.equal(ott.capabilities.multiProfile, true);

    const signed = await ott.auth.signInWithPassword({ email: 'u@example.com', password: 'pw' });
    assert.equal(signed.user?.plan, 'ultra');

    const profiles = await ott.profiles.list();
    assert.equal(profiles[0]?.id, 'p-1');
    assert.equal(ott.auth.getSession().accessToken, 'fresh-tok');

    await ott.profiles.select('p-1');
    await ott.profiles.upsert({ id: 'p-1', name: 'Updated' });
    await ott.profiles.upsert({ name: 'New Profile' });
    await ott.profiles.remove('p-1');

    const dc = await ott.auth.initiateDeviceCode();
    assert.equal(dc.code, 'ABCD');
    assert.equal((await ott.auth.pollDeviceCode(dc.deviceCode)).accessToken, 'dc-tok');

    await ott.auth.signOut();
    assert.equal(ott.auth.getSession().authenticated, false);
    assert.ok(calls.some((c) => c.method === 'PATCH' && c.path === '/accounts/v1/me/multiprofiles/p-1'));
    assert.ok(calls.some((c) => c.method === 'POST' && c.path === '/accounts/v1/me/multiprofiles'));
  });

  it('should preserve session on transient 503 refresh outage and clear session with onSessionExpired on terminal 401', async () => {
    let refreshStatus = 503;
    let expiredCalls = 0;

    const fetchImpl: FetchLike = async (url, init) => {
      const body: unknown = init?.body ? JSON.parse(init.body) : {};
      const grantType = body && typeof body === 'object' ? Reflect.get(body, 'grant_type') : undefined;
      if (url.includes('/auth/v1/token') && grantType === 'password') {
        return {
          ok: true,
          status: 200,
          headers: makeHeaders({ 'content-type': 'application/json' }),
          json: async () => ({ access_token: 'acc-1', refresh_token: 'ref-1', account_id: 'u-1' }),
        };
      }
      if (url.includes('/auth/v1/token') && grantType === 'refresh_token') {
        return { ok: false, status: refreshStatus, headers: makeHeaders(), json: async () => ({}) };
      }
      return { ok: false, status: 401, headers: makeHeaders(), json: async () => ({}) };
    };

    const ott = createStreamingOttBackendAdapter({
      baseUrl: 'https://ott.local',
      fetchImpl,
      onSessionExpired: () => {
        expiredCalls += 1;
      },
    });

    await ott.auth.signInWithPassword({ email: 'a@b.com', password: 'pw' });
    await assert.rejects(() => ott.profiles.list(), /401/);
    assert.equal(ott.auth.getSession().authenticated, true);
    assert.equal(expiredCalls, 0);

    refreshStatus = 401;
    await assert.rejects(() => ott.profiles.list(), /401/);
    assert.equal(ott.auth.getSession().authenticated, false);
    assert.equal(expiredCalls, 1);
  });

  it('should compose catalog, userData, playback, and ecosystem endpoints end-to-end', async () => {
    const rawItem = { id: 'ott-1', title: 'Frontier', kind: 'SERIES' };
    const fetchImpl: FetchLike = async (url) => {
      const parsed = new URL(url);
      let payload: unknown = { items: [rawItem], total: 1 };
      if (parsed.pathname === '/content/v2/discover/home_feed') {
        payload = {
          hero: rawItem,
          continue_watching: [rawItem],
          next_up: [rawItem],
          rails: [{ id: 'r1', title: 'Top', items: [rawItem] }],
        };
      } else if (parsed.pathname === '/content/v2/cms/objects/ott-1') {
        payload = rawItem;
      } else if (parsed.pathname === '/content/v2/live/schedule') {
        payload = { programs: [{ id: 'epg-1' }] };
      } else if (parsed.pathname === '/playback/v2/ott-1/play') {
        payload = { url: 'https://cdn.ott/ott-1.mpd', token: 'lease-1', max_concurrent_streams: 3, active_streams: 1 };
      }
      return {
        ok: true,
        status: 200,
        headers: makeHeaders({ 'content-type': 'application/json' }),
        json: async () => payload,
      };
    };

    const ott = createStreamingOttBackendAdapter({ baseUrl: 'https://ott.example', fetchImpl });
    assert.equal((await ott.catalog.getLibraries()).length, 3);
    assert.equal((await ott.catalog.getHomeFeed()).hero?.id, 'ott-1');
    assert.equal((await ott.catalog.browse({ libraryId: 'simulcast', genre: 'Sci-Fi' })).total, 1);
    assert.equal((await ott.catalog.getItemDetails('ott-1')).id, 'ott-1');

    const play = await ott.playback.resolvePlaybackInfo('ott-1');
    assert.equal(play.streamUrl, 'https://cdn.ott/ott-1.mpd');
    assert.equal(play.maxConcurrentStreams, 3);
    await ott.playback.reportProgress({ itemId: 'ott-1', positionSec: 90, state: 'playing', sessionToken: 'lease-1' });
    await ott.playback.stopPlayback({ itemId: 'ott-1', positionSec: 90, sessionToken: 'lease-1' });

    assert.equal((await ott.liveTv.getChannels()).length, 1);
    assert.equal((await ott.liveTv.getGuide({ startIso: '2026-01-01' })).length, 1);
    await ott.downloads.requestOfflineEntitlement('ott-1');
    assert.equal((await ott.admin.getServerInfo())['managedCloud'], true);
  });
});
