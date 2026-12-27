import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBoundedCache } from '#core/memory/boundedCache';
import { createMemoryPressureManager } from '#core/memory/memoryPressureManager';

describe('createBoundedCache', () => {
  it('enforces maxEntries using O(1) LRU eviction and promotes on get', () => {
    const evicted: Array<[string, string]> = [];
    const cache = createBoundedCache<string>({
      maxEntries: 2,
      onEvict: (key, value) => evicted.push([key, value]),
    });

    assert.equal(cache.set('a', 'alpha'), true);
    assert.equal(cache.set('b', 'beta'), true);
    assert.equal(cache.get('a'), 'alpha'); // promotes 'a' to MRU; 'b' is now LRU
    assert.equal(cache.get('missing'), undefined);

    assert.equal(cache.set('c', 'gamma'), true);
    assert.deepEqual(evicted, [['b', 'beta']]);
    assert.equal(cache.has('b'), false);
    assert.equal(cache.has('a'), true);
    assert.equal(cache.has('c'), true);

    const s = cache.stats();
    assert.equal(s.size, 2);
    assert.equal(s.hits, 1);
    assert.equal(s.misses, 1);
    assert.equal(s.evictions, 1);
    assert.equal(s.maxEntries, 2);
    assert.equal(s.maxBytes, undefined);
  });

  it('enforces maxBytes, updates existing keys in-place without false evictions, and guards oversized entries', () => {
    const evicted: Array<[string, string]> = [];
    const cache = createBoundedCache<string>({
      maxEntries: 10,
      maxBytes: 10,
      estimateBytes: (val) => val.length,
      onEvict: (key, value) => evicted.push([key, value]),
    });

    assert.equal(cache.set('k1', '1234'), true); // 4 bytes
    assert.equal(cache.set('k2', '5678'), true); // 8 bytes total
    assert.equal(cache.stats().bytes, 8);

    // Updating existing key moves it to MRU and adjusts byte accounting cleanly
    assert.equal(cache.set('k1', '12345'), true); // 5 + 4 = 9 bytes
    assert.equal(cache.stats().bytes, 9);
    assert.equal(evicted.length, 0);

    // Adding 4 bytes pushes total to 13 > 10; k2 (LRU) is evicted
    assert.equal(cache.set('k3', 'abcd'), true);
    assert.deepEqual(evicted, [['k2', '5678']]);
    assert.equal(cache.stats().bytes, 9);

    // Oversized single entry (> maxBytes) is skipped without evicting existing items
    assert.equal(cache.set('huge', '0123456789abcdef'), false);
    assert.equal(cache.has('huge'), false);
    assert.equal(cache.has('k1'), true);
    assert.equal(cache.has('k3'), true);

    // Overwriting an existing key with an oversized entry removes stale value safely
    assert.equal(cache.set('k1', '0123456789abcdef'), false);
    assert.equal(cache.has('k1'), false);
    assert.equal(cache.stats().bytes, 4);
  });

  it('supports has, delete, clear, and handles non-positive limits and invalid byte estimates', () => {
    const zeroCache = createBoundedCache<number>({ maxEntries: 0 });
    assert.equal(zeroCache.set('a', 1), false);
    assert.equal(zeroCache.stats().size, 0);

    const cache = createBoundedCache<number>({
      maxEntries: 3,
      maxBytes: 100,
      estimateBytes: (v) => (v < 0 ? Number.NaN : v),
    });
    assert.equal(cache.set('neg', -5), true);
    assert.equal(cache.set('pos', 20), true);
    assert.equal(cache.stats().bytes, 20);
    assert.equal(cache.has('neg'), true);
    assert.equal(cache.delete('missing'), false);
    assert.equal(cache.delete('pos'), true);
    assert.equal(cache.stats().bytes, 0);
    cache.clear();
    assert.equal(cache.stats().size, 0);
  });

  it('reclaims LRU entries via evictTo across entry-count and byte-budget ratios', () => {
    const evicted: string[] = [];
    const cache = createBoundedCache<string>({
      maxEntries: 6,
      maxBytes: 600,
      estimateBytes: (v) => v.length * 100,
      onEvict: (key) => evicted.push(key),
    });

    cache.set('a', 'x');
    cache.set('b', 'x');
    cache.set('c', 'x');
    cache.set('d', 'x');
    assert.equal(cache.stats().size, 4);
    assert.equal(cache.stats().bytes, 400);

    assert.equal(cache.evictTo(1), 0);
    assert.equal(cache.evictTo(2), 0);

    assert.equal(cache.evictTo(0.5), 2);
    assert.deepEqual(evicted, ['a', 'b']);
    assert.equal(cache.stats().size, 2);
    assert.equal(cache.stats().bytes, 200);

    assert.equal(cache.evictTo(0), 2);
    assert.deepEqual(evicted, ['a', 'b', 'c', 'd']);
    assert.equal(cache.stats().size, 0);
    assert.equal(cache.stats().bytes, 0);

    cache.set('e', 'x');
    assert.equal(cache.evictTo(-0.5), 1);
    assert.equal(cache.stats().size, 0);
  });
});

describe('createMemoryPressureManager', () => {
  it('notifies subscribers deterministically, isolates errors, and supports idempotent unregister', () => {
    const events: string[] = [];
    const errors: Array<[string, unknown]> = [];
    const manager = createMemoryPressureManager({
      onError: (id, err) => errors.push([id, err]),
    });

    const unsubA = manager.register('a', (level) => events.push(`a:${level}`));
    const unsubB = manager.register('b', () => {
      throw new Error('boom');
    });
    const unsubC = manager.register('c', (level) => events.push(`c:${level}`));

    assert.equal(manager.getSubscriberCount(), 3);
    manager.notify('moderate');
    assert.deepEqual(events, ['a:moderate', 'c:moderate']);
    assert.equal(errors.length, 1);
    assert.equal(errors[0]?.[0], 'b');

    // Idempotent unregister
    unsubB();
    unsubB();
    assert.equal(manager.getSubscriberCount(), 2);

    // Re-registering same id must not be removed by stale unsubA
    const unsubA2 = manager.register('a', (level) => events.push(`a2:${level}`));
    unsubA();
    assert.equal(manager.getSubscriberCount(), 2);

    manager.notify('critical');
    assert.deepEqual(events, ['a:moderate', 'c:moderate', 'a2:critical', 'c:critical']);

    unsubA2();
    unsubC();
    assert.equal(manager.getSubscriberCount(), 0);
  });

  it('clears all subscribers on destroy and works with bounded caches under pressure', () => {
    const manager = createMemoryPressureManager();
    const cache = createBoundedCache<string>({ maxEntries: 4 });
    cache.set('1', 'a');
    cache.set('2', 'b');
    cache.set('3', 'c');
    cache.set('4', 'd');

    manager.register('cache', (level) => {
      cache.evictTo(level === 'critical' ? 0 : 0.5);
    });

    manager.notify('moderate');
    assert.equal(cache.stats().size, 2);

    manager.notify('critical');
    assert.equal(cache.stats().size, 0);

    manager.destroy();
    assert.equal(manager.getSubscriberCount(), 0);
    cache.set('5', 'e');
    manager.notify('critical');
    assert.equal(cache.stats().size, 1);
  });
});
