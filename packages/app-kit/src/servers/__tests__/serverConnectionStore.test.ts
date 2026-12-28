import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createServerConnectionStore } from '../serverConnectionStore.ts';

describe('app-kit/servers/serverConnectionStore', () => {
  it('persists profiles, redacts credentials from getRedactedSummary, and handles switch/remove/disconnect', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };

    const store = createServerConnectionStore({
      storage,
      initialProfiles: [{ id: 's1', name: 'Primary', targetUrl: 'https://demo.invalid', mode: 'direct', flavor: 'jellyfin', userId: 'u1', username: 'alice', accessToken: 'secret-tok' }],
    });
    assert.equal(store.getRedactedSummary().connected, true);
    assert.equal(Reflect.get(store.getRedactedSummary(), 'accessToken'), undefined);

    store.save({ id: 's2', name: 'Gateway', targetUrl: 'https://gw.invalid', gatewayUrl: 'https://bridge.invalid', mode: 'gateway', flavor: 'ott' });
    assert.equal(store.getActive()?.id, 's2');
    assert.equal(store.switchActive('s1')?.id, 's1');
    store.disconnect();
    assert.equal(store.getRedactedSummary().connected, false);
    assert.equal(store.remove('s2'), true);
  });
});
