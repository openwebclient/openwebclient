import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createFeatureFlags } from '@openwebclient/core/featureFlags';
import { createRemoteFeatureFlagSync } from '#device-profiles/oemHooks/remoteFeatureFlagSync';

describe('createRemoteFeatureFlagSync', () => {
  it('syncs remote feature flags with TTL caching, ETag handling, and offline fallback', async () => {
    const flags = createFeatureFlags({ defaults: { betaPlayer: false, maxAds: 2 } });
    let calls = 0;
    let clock = 1000;
    const syncer = createRemoteFeatureFlagSync({
      featureFlags: flags,
      ttlMs: 30_000,
      now: () => clock,
      fetcher: async ({ etag }) => {
        calls += 1;
        if (calls === 1) return { flags: { betaPlayer: true }, etag: 'etag-1' };
        if (calls === 2) {
          assert.equal(etag, 'etag-1');
          return { flags: {}, etag: 'etag-1', notModified: true };
        }
        throw new Error('network down');
      },
    });

    const r1 = await syncer.sync();
    assert.equal(r1.source, 'remote');
    assert.equal(r1.updated, true);
    assert.equal(flags.isEnabled('betaPlayer'), true);

    clock += 5_000;
    const rCached = await syncer.sync();
    assert.equal(rCached.source, 'cache');
    assert.equal(calls, 1);

    clock += 35_000;
    const r2 = await syncer.sync();
    assert.equal(r2.source, 'cache');
    assert.equal(calls, 2);

    const r3 = await syncer.sync({ force: true });
    assert.equal(r3.source, 'fallback');
    assert.equal(flags.isEnabled('betaPlayer'), true);
  });

  it('tracks getLastSyncAt and emits updates cleanly', async () => {
    let nowMs = 1000;
    const bus = createEventBus();
    const flags = createFeatureFlags({ defaults: { newUi: false } });
    let mode = 'remote';
    const syncer = createRemoteFeatureFlagSync({
      featureFlags: flags,
      eventBus: bus,
      ttlMs: 5000,
      now: () => nowMs,
      fetcher: async () => {
        if (mode === '304') return { flags: {}, notModified: true, etag: 'v2' };
        if (mode === 'err') throw new Error('network down');
        return { flags: { newUi: true }, etag: 'v1' };
      },
    });

    const first = await syncer.sync();
    assert.equal(first.source, 'remote');
    assert.equal(first.updated, true);
    assert.equal(syncer.getLastSyncAt(), 1000);

    const cached = await syncer.sync();
    assert.equal(cached.source, 'cache');

    nowMs += 6000;
    mode = '304';
    const notMod = await syncer.sync();
    assert.equal(notMod.source, 'cache');

    mode = 'err';
    const fb = await syncer.sync({ force: true });
    assert.equal(fb.source, 'fallback');
    assert.equal(fb.updated, false);
  });
});
