import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPersistedStorage } from '@openwebclient/core/web/persistedStorage';
import type { FetchLike } from '@openwebclient/data-types/runtime';
import { createServerRegistry } from '#contract/serverRegistry';

function createMemoryStorageDriver() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string): string | null => (map.has(k) ? (map.get(k) ?? null) : null),
    setItem: (k: string, v: string): void => { map.set(k, String(v)); },
    removeItem: (k: string): void => { map.delete(k); },
    key: (i: number): string | null => [...map.keys()][i] ?? null,
    get length(): number { return map.size; },
  };
}

describe('createServerRegistry', () => {
  it('should hydrate saved profiles from PersistedStorage and select the persisted active server', () => {
    const storage = createPersistedStorage({ backend: createMemoryStorageDriver(), namespace: 'reg' });
    const first = createServerRegistry({
      storage,
      initialServers: [{ id: 'srv-1', name: 'Home', url: 'https://home.local/', flavor: 'jellyfin' }],
    });
    first.upsertServer({ id: 'srv-2', name: 'Cloud OTT', url: 'https://ott.example.com///', flavor: 'ott' });
    first.setActiveServer('srv-2');

    const rehydrated = createServerRegistry({ storage });
    assert.equal(rehydrated.listServers().length, 2);
    assert.equal(rehydrated.getActiveServer()?.id, 'srv-2');
    assert.equal(rehydrated.getActiveServer()?.url, 'https://ott.example.com');
  });

  it('should return null when selecting an unknown server id and fall back when active server is removed', () => {
    const registry = createServerRegistry({
      initialServers: [
        { id: 'srv-a', name: 'A', url: 'https://a.local', flavor: 'jellyfin' },
        { id: 'srv-b', name: 'B', url: 'https://b.local', flavor: 'ott' },
      ],
    });
    assert.equal(registry.setActiveServer('missing-id'), null);
    assert.equal(registry.getActiveServer()?.id, 'srv-a');
    assert.equal(registry.removeServer('srv-a'), true);
    assert.equal(registry.getActiveServer()?.id, 'srv-b');
    assert.equal(registry.removeServer('srv-unknown'), false);
  });

  it('should return parsed public server metadata when /System/Info/Public responds 200 and ok false on failure', async () => {
    const okFetch: FetchLike = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ServerName: 'Living Room JF', Version: '10.10.3', StartupWizardCompleted: true }),
    });
    const registry = createServerRegistry({ fetchImpl: okFetch });
    const result = await registry.pingServer('https://media.local///');
    assert.deepEqual(result, {
      ok: true,
      url: 'https://media.local',
      serverName: 'Living Room JF',
      version: '10.10.3',
      startupWizardCompleted: true,
    });

    const emptyResult = await createServerRegistry({ fetchImpl: null }).pingServer('');
    assert.deepEqual(emptyResult, { ok: false, url: '' });

    const httpFail = await createServerRegistry({
      fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    }).pingServer('https://down.local');
    assert.equal(httpFail.ok, false);

    const thrown = await createServerRegistry({
      fetchImpl: async () => { throw new Error('ECONNREFUSED'); },
    }).pingServer('https://offline.local');
    assert.equal(thrown.ok, false);
  });
});
