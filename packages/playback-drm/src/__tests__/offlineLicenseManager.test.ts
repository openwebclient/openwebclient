import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPersistedStorage } from '@openwebclient/core/web/persistedStorage';
import { createOfflineLicenseManager } from '#playback-drm/offlineLicenseManager';

describe('createOfflineLicenseManager', () => {
  it('saves, lists, queries, prunes expired, and revokes offline persistent DRM licenses', () => {
    const storage = createPersistedStorage();
    const offline = createOfflineLicenseManager({ storage });
    const now = 1_000_000;
    offline.saveLicense({
      itemId: 'ep-1',
      sessionId: 'sess-1',
      keySystem: 'com.widevine.alpha',
      expiresAtMs: now + 60_000,
    });
    offline.saveLicense({
      itemId: 'ep-2',
      sessionId: 'sess-2',
      keySystem: 'com.widevine.alpha',
      expiresAtMs: now + 10_000,
    });
    assert.equal(offline.getLicense('ep-1', now)?.sessionId, 'sess-1');
    assert.equal(offline.listActiveLicenses(now).length, 2);
    assert.equal(offline.pruneExpired(now + 20_000), 1);
    assert.equal(offline.getLicense('ep-2', now + 20_000), null);
    assert.equal(offline.revokeLicense('ep-1'), true);
    assert.equal(offline.getLicense('ep-1', now), null);

    assert.throws(
      () => offline.saveLicense({ itemId: ' ', sessionId: 's', keySystem: 'k', expiresAtMs: now + 1000 }),
      /non-empty/,
    );
    assert.throws(
      () => offline.saveLicense({ itemId: 'ep-3', sessionId: 's', keySystem: 'k', expiresAtMs: Number.NaN }),
      /finite expiresAtMs/,
    );
  });
});
