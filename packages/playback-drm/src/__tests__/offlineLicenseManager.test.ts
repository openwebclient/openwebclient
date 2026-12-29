import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPersistedStorage } from '@openwebclient/core/web/persistedStorage';
import { createOfflineLicenseManager } from '#playback-drm/offlineLicenseManager';

describe('createOfflineLicenseManager', () => {
  it('saves, lists, queries, and revokes offline persistent DRM licenses', () => {
    const offline = createOfflineLicenseManager({ storage: createPersistedStorage() });
    offline.saveLicense({
      itemId: 'ep-1',
      sessionId: 'sess-1',
      keySystem: 'com.widevine.alpha',
      expiresAtMs: Date.now() + 60_000,
    });
    assert.equal(offline.getLicense('ep-1')?.sessionId, 'sess-1');
    assert.equal(offline.listActiveLicenses().length, 1);
    assert.equal(offline.revokeLicense('ep-1'), true);
    assert.equal(offline.getLicense('ep-1'), null);
  });
});
