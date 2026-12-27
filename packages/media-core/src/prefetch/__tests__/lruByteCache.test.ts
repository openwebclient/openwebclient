import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBoundedPrefetchCache } from '#src/prefetch/lruByteCache';

describe('createBoundedPrefetchCache', () => {
  it('enforces maxBytes LRU eviction, TTL expiry, and consume semantics', () => {
    let clock = 1000;
    const cache = createBoundedPrefetchCache({
      maxBytes: 1024,
      ttlMs: 2000,
      now: () => clock,
    });

    assert.equal(cache.set('https://a', 'text/plain', new Uint8Array(600)), true);
    assert.equal(cache.set('https://b', 'text/plain', new Uint8Array(600)), true);
    assert.equal(cache.get('https://a'), null);
    assert.ok(cache.get('https://b'));
    assert.equal(cache.getStats().evictions, 1);

    clock += 3000;
    assert.equal(cache.get('https://b'), null);

    assert.equal(cache.set('https://c', 'text/plain', new Uint8Array(100)), true);
    assert.ok(cache.consume('https://c'));
    assert.equal(cache.get('https://c'), null);
    cache.clear();
  });
});
