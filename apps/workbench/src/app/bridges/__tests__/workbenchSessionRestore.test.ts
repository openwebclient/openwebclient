import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import { createPlaybackEngine } from '@openwebclient/media-core';
import { createDeviceContext } from '@openwebclient/platform';
import { clearJellyfinSession, getSavedServerUrl, persistJellyfinSession, restoreJellyfinSession } from '../workbenchSessionRestore.ts';

const createMemoryStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value); },
  };
};

describe('workbench/bridges/workbenchSessionRestore', () => {
  it('persists and restores Jellyfin session with non-empty userId and accessToken', async () => {
    const storage = createMemoryStorage();
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const player = createPlaybackEngine({ deviceContext: createDeviceContext({ targetId: 'desktop-web' }), eventBus, store });

    persistJellyfinSession({ serverUrl: 'https://jf.example', serverName: 'Home JF', user: { id: 'u-1', name: 'Alice' }, accessToken: 'tok-abc' }, storage);
    assert.equal(getSavedServerUrl(storage), 'https://jf.example');

    let summary = '';
    let rendered = 0;
    const restored = await restoreJellyfinSession({
      store,
      getPlayer: () => player,
      onSummaryChange: (s) => { summary = s; },
      setActiveBackend: () => {},
      setActiveItems: () => {},
      setActivePlayingItem: () => {},
      renderState: () => { rendered += 1; },
      storage,
      loadSnapshot: async (input) => {
        assert.equal(input.user.id, 'u-1');
        assert.equal(input.accessToken, 'tok-abc');
        return { flavor: 'jellyfin', backendId: 'jellyfin-live', label: 'Jellyfin · Home JF', items: [], profiles: [{ id: 'u-1', name: 'Alice', maturity: 'All Ages' }], capabilitiesSummary: 'Live' };
      },
    });

    assert.equal(restored, true);
    assert.equal(summary, 'Jellyfin · Home JF');
    assert.equal(rendered, 1);
  });

  it('clears expired accessToken on boot 401 while preserving saved serverUrl', async () => {
    const storage = createMemoryStorage();
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const player = createPlaybackEngine({ deviceContext: createDeviceContext({ targetId: 'desktop-web' }), eventBus, store });

    persistJellyfinSession({ serverUrl: 'https://jf.example', serverName: 'Home JF', user: { id: 'u-1', name: 'Alice' }, accessToken: 'expired-tok' }, storage);

    const restored = await restoreJellyfinSession({
      store,
      getPlayer: () => player,
      onSummaryChange: () => {},
      setActiveBackend: () => {},
      setActiveItems: () => {},
      setActivePlayingItem: () => {},
      renderState: () => {},
      storage,
      loadSnapshot: async () => { throw new Error('JELLYFIN GET /Users/u-1/Views failed: 401 Unauthorized'); },
    });

    assert.equal(restored, false);
    assert.equal(getSavedServerUrl(storage), 'https://jf.example');
    assert.ok(store.getState().notifications.some((n) => String(n['message']).includes('session expired')));

    clearJellyfinSession(storage);
    assert.equal(getSavedServerUrl(storage), 'https://jf.example');
  });

  it('clears stale token when userId is empty without calling loadSnapshot', async () => {
    const storage = createMemoryStorage();
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const player = createPlaybackEngine({ deviceContext: createDeviceContext({ targetId: 'desktop-web' }), eventBus, store });
    persistJellyfinSession({ serverUrl: 'https://jf.example', serverName: 'Home JF', user: { id: '', name: 'Alice' }, accessToken: 'tok-stale' }, storage);

    let called = false;
    const restored = await restoreJellyfinSession({
      store,
      getPlayer: () => player,
      onSummaryChange: () => {},
      setActiveBackend: () => {},
      setActiveItems: () => {},
      setActivePlayingItem: () => {},
      renderState: () => {},
      storage,
      loadSnapshot: async () => { called = true; throw new Error('should not be called'); },
    });

    assert.equal(restored, false);
    assert.equal(called, false);
    assert.equal(getSavedServerUrl(storage), 'https://jf.example');
  });
});
