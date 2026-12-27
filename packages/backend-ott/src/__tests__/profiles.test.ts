import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import type { ProfileRecord } from '@openwebclient/backend-contract/types';
import type { StreamingOttState } from '#ott/authAndProfiles';
import { createStreamingOttProfiles } from '#ott/profiles';

describe('createStreamingOttProfiles', () => {
  it('should list, select, create, update, and remove OTT multi-profiles', async () => {
    const state: StreamingOttState = {
      accessToken: 'tok',
      refreshToken: 'ref',
      activeProfileId: null,
      currentUser: null,
    };
    const calls: Array<{ method: string; path: string }> = [];

    const request = createJsonHttpClient({
      origin: 'https://ott.local',
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        const method = init?.method || 'GET';
        calls.push({ method, path: parsed.pathname });
        const payload = method === 'GET'
          ? { profiles: [{ id: 'p-1', name: 'Primary' }] }
          : (init?.body ? JSON.parse(init.body) : { id: 'p-new', name: 'Created' });
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const sut = createStreamingOttProfiles({ request, state });
    const list: ProfileRecord[] = await sut.list();
    assert.equal(list[0]?.id, 'p-1');

    assert.deepEqual(await sut.select('p-1'), { activeProfileId: 'p-1' });
    assert.equal(state.activeProfileId, 'p-1');

    await sut.upsert({ id: 'p-1', name: 'Updated' });
    await sut.upsert({ name: 'Kids', isKids: true });
    assert.deepEqual(await sut.remove('p-1'), { removed: 'p-1' });

    assert.ok(calls.some((c) => c.method === 'POST' && c.path === '/accounts/v1/me/multiprofiles/p-1/activate'));
    assert.ok(calls.some((c) => c.method === 'PATCH' && c.path === '/accounts/v1/me/multiprofiles/p-1'));
    assert.ok(calls.some((c) => c.method === 'POST' && c.path === '/accounts/v1/me/multiprofiles'));
    assert.ok(calls.some((c) => c.method === 'DELETE' && c.path === '/accounts/v1/me/multiprofiles/p-1'));
  });
});
