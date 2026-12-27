import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSduiLayoutClient } from '#core/sdui/createSduiLayoutClient';
import { SUPPORTED_SDUI_SCHEMA_VERSION } from '#core/sdui/validateSduiDocument';
import { createPersistedStorage } from '#core/web/persistedStorage';

function makeDoc(etag: string, ttlSeconds = 60) {
  return {
    schemaVersion: SUPPORTED_SDUI_SCHEMA_VERSION,
    layoutId: 'home-main',
    etag,
    ttlSeconds,
    sections: [{ id: 'hero', componentType: 'sbc-hero' }],
  };
}

describe('createSduiLayoutClient', () => {
  it('should throw TypeError when endpointUrl is missing', () => {
    assert.throws(() => createSduiLayoutClient({ endpointUrl: '   ' }), TypeError);
  });

  it('should fetch, cache with ETag, handle 304 not-modified, serve SWR stale-while-revalidate, and fall back offline', async () => {
    let clock = 1000;
    const storage = createPersistedStorage({ namespace: 'sdui-test', now: () => clock });
    const seenHeaders: Array<Readonly<Record<string, string>> | undefined> = [];
    let nextStatus = 200;
    let nextDoc = makeDoc('etag-v1', 10);

    const client = createSduiLayoutClient({
      endpointUrl: 'https://api.example.com/sdui/home',
      storage,
      now: () => clock,
      staticFallbackDocument: makeDoc('etag-static'),
      fetchImpl: async (_url, init) => {
        seenHeaders.push(init?.headers);
        return {
          ok: nextStatus < 400,
          status: nextStatus,
          headers: { get: (k) => (k.toLowerCase() === 'etag' ? nextDoc.etag : null) },
          json: async () => nextDoc,
        };
      },
    });

    const first = await client.fetchLayout();
    assert.equal(first.ok, true);
    assert.equal(first.source, 'network');
    assert.equal(first.etag, 'etag-v1');
    assert.equal(client.getCached()?.etag, 'etag-v1');

    const freshHit = await client.fetchLayout();
    assert.equal(freshHit.source, 'cache-swr');
    assert.equal(freshHit.stale, false);

    clock += 20_000;
    nextStatus = 304;
    const swr = await client.fetchLayout();
    assert.equal(swr.source, 'cache-swr');
    assert.equal(swr.stale, true);
    const reval = await swr.revalidationPromise;
    assert.equal(reval?.source, 'not-modified');
    assert.equal(seenHeaders.at(-1)?.['If-None-Match'], 'etag-v1');

    nextStatus = 503;
    const cachedFallback = await client.fetchLayout({ forceNetwork: true });
    assert.equal(cachedFallback.source, 'cache-fallback');

    client.clearCache();
    const staticFallback = await client.fetchLayout({ forceNetwork: true });
    assert.equal(staticFallback.source, 'static-fallback');
    assert.equal(staticFallback.etag, 'etag-static');
  });
});
