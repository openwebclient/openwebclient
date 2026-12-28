import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createWorkbenchServerStore } from '../serverProfiles.ts';
import type { ServerStorageLike } from '../serverStorage.ts';

function createMemoryStorage(): ServerStorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, val) => {
      data[key] = val;
    },
  };
}

describe('workbench/features/servers/serverProfiles', () => {
  it('seeds defaults, negotiates gateway for HTTPS->LAN, and persists across reloads', () => {
    const storage = createMemoryStorage();
    const store = createWorkbenchServerStore({
      storage,
      pageOrigin: 'https://openwebclient-workbench.web.app',
    });

    assert.equal(store.list().length, 2);
    assert.equal(store.getActive()?.id, 'demo-jellyfin');

    const lanTarget = `http://${[192, 168, 1, 77].join('.')}:8096`;
    store.upsert({
      id: 'home-lan',
      name: 'Home LAN Jellyfin',
      targetUrl: lanTarget,
      gatewayUrl: 'https://bridge.example.invalid',
      mode: 'direct',
      flavor: 'jellyfin',
    });

    const switched = store.switchServer('home-lan');
    assert.ok(switched);
    assert.equal(switched.negotiation.mode, 'gateway');

    const client = store.createClient();
    assert.ok(client);
    assert.equal(
      client.buildStreamUrl('/Videos/1/stream.mp4'),
      `https://bridge.example.invalid/proxy/t/${encodeURIComponent(lanTarget)}/Videos/1/stream.mp4`,
    );

    // Built-in defaults cannot be removed, custom profiles can
    assert.equal(store.remove('demo-jellyfin'), false);

    const reloaded = createWorkbenchServerStore({
      storage,
      pageOrigin: 'https://openwebclient-workbench.web.app',
    });
    assert.equal(reloaded.getActive()?.id, 'home-lan');
    assert.equal(reloaded.remove('home-lan'), true);
  });
});
