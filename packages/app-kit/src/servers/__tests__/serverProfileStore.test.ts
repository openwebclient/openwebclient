import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createServerProfileStore } from '../serverProfileStore.ts';
import type { ServerStorageLike } from '../serverStorage.ts';

describe('app-kit/servers/serverProfileStore', () => {
  it('protects protectedServerIds, persists upserts/switches, and creates clients', () => {
    const map = new Map<string, string>();
    const storage: ServerStorageLike = {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => { map.set(key, value); },
    };

    const store = createServerProfileStore({
      storageKey: 'test:servers:v1',
      storage,
      protectedServerIds: ['demo-jf'],
      defaultServers: [
        { id: 'demo-jf', name: 'Demo JF', targetUrl: 'https://demo.invalid/jf', mode: 'direct', flavor: 'jellyfin' },
      ],
    });

    assert.equal(store.getActive()?.id, 'demo-jf');
    assert.equal(store.remove('demo-jf'), false);

    store.upsert({ id: 'custom-1', name: 'Custom', targetUrl: 'https://custom.invalid', mode: 'direct', flavor: 'ott' });
    assert.equal(store.list().length, 2);
    assert.equal(store.switchServer('custom-1')?.current.id, 'custom-1');
    assert.ok(store.createClient() !== null);
    assert.equal(store.remove('custom-1'), true);
  });
});
