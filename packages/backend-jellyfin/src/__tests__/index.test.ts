import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FetchLike } from '@openwebclient/backend-contract/httpClient';
import { createJellyfinBackendAdapter } from '#jellyfin/index';

describe('createJellyfinBackendAdapter', () => {
  it('should compose MediaBrowser auth header, REST slices, connectSocket, and validate MediaBackendContract', async () => {
    const calls: Array<{ method: string; path: string; body: unknown }> = [];
    const fetchImpl: FetchLike = async (url, init = {}) => {
      const parsed = new URL(url);
      const body: unknown = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ method: init.method || 'GET', path: parsed.pathname, body });

      let payload: unknown = { Items: [], MediaSources: [{ Id: 'ms-1', SupportsDirectPlay: true }] };
      if (parsed.pathname === '/Users/AuthenticateByName') {
        payload = { AccessToken: 'jf-tok', User: { Id: 'u-1', Name: 'Brad', Policy: { IsAdministrator: true } } };
      } else if (parsed.pathname === '/System/Info/Public') {
        payload = { ServerName: 'HomeJF', Version: '10.10.3' };
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => payload,
      };
    };

    const jf = createJellyfinBackendAdapter({ serverUrl: 'https://jf.local/', fetchImpl });
    assert.equal(jf.id, 'jellyfin');
    assert.equal(jf.capabilities.quickConnect, true);

    assert.deepEqual(await jf.auth.discoverServer(), { ServerName: 'HomeJF', Version: '10.10.3' });
    const session = await jf.auth.signInWithPassword({ username: 'brad', password: 'pw' });
    assert.equal(session.accessToken, 'jf-tok');
    assert.equal(session.user.isAdmin, true);
    assert.ok(jf.buildAuthHeader().includes('Token="jf-tok"'));

    const sock = jf.connectSocket({
      webSocketFactory: () => ({ readyState: 1, send() {}, close() {}, addEventListener() {} }),
    });
    assert.equal(typeof sock.connect, 'function');
    assert.ok(sock.url.includes('api_key=jf-tok'));

    await jf.auth.signOut();
    assert.equal(jf.auth.getSession().authenticated, false);
    assert.ok(calls.some((c) => c.path === '/Sessions/Logout'));
  });
});
