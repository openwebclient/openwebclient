import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  resolvePrefetchedShakaResponse,
  wrapShakaRequestWithPrefetchCache,
} from '#playback-driver-shaka/prefetchCacheHook';

describe('prefetchCacheHook', () => {
  it('serves cached bytes synchronously on cache hit and falls back to network loader on miss', async () => {
    const cachedBytes = new Uint8Array([1, 2, 3, 4]);
    const fakeCache = {
      consumeCached: (url: string) =>
        url === 'https://cdn/hit.mpd'
          ? { url, contentType: 'application/dash+xml', bytes: cachedBytes, fetchedAtMs: 1, expiresAtMs: 999999, sizeBytes: 4 }
          : null,
    };

    const hit = resolvePrefetchedShakaResponse(fakeCache, 'https://cdn/hit.mpd');
    assert.equal(hit?.fromCache, true);
    assert.equal(hit?.headers['content-type'], 'application/dash+xml');
    assert.equal(hit?.data.byteLength, 4);

    let fallbackCalls = 0;
    const loader = wrapShakaRequestWithPrefetchCache(fakeCache, async (uri) => {
      fallbackCalls += 1;
      return { uri, fromCache: false };
    });

    const cachedRes = await loader('https://cdn/hit.mpd');
    assert.equal(cachedRes.fromCache, true);
    const netRes = await loader('https://cdn/miss.mpd');
    assert.equal(netRes.fromCache, false);
    assert.equal(fallbackCalls, 1);
  });
});
