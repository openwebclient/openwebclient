import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPersistedStorage } from '#core/web/persistedStorage';

describe('createPersistedStorage', () => {
  it('should persist schema-versioned slices with TTL expiration and survive quota/storage errors', () => {
    let nowMs = 10_000;
    const store = createPersistedStorage({ namespace: 'test', schemaVersion: 2, now: () => nowMs });
    assert.equal(store.set('settings', { closedCaptions: true, locale: 'ja-JP' }, { ttlMs: 5000 }), true);
    assert.deepEqual(store.hydrateSlice('settings', { closedCaptions: false, volume: 1 }), {
      closedCaptions: true,
      locale: 'ja-JP',
      volume: 1,
    });

    nowMs += 6000;
    assert.deepEqual(store.get('settings', { fallback: true }), { fallback: true });

    const broken = createPersistedStorage({
      backend: {
        getItem() { throw new Error('SecurityError'); },
        setItem() { throw new Error('QuotaExceededError'); },
        removeItem() { throw new Error('SecurityError'); },
      },
    });
    assert.equal(broken.set('k', 'v'), false);
    assert.equal(broken.get('k', 'safe'), 'safe');
  });
});
