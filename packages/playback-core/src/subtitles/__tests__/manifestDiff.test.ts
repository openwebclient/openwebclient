import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { diffSubtitleTrackManifest } from '@openwebclient/playback-core';

describe('diffSubtitleTrackManifest', () => {
  it('computes added, removed, and unchanged tracks while ignoring off/empty entries', () => {
    const diff = diffSubtitleTrackManifest(['off', 'en', 'ja', ''], ['es', 'en', 'fr']);
    assert.deepEqual(diff.added, ['es', 'fr']);
    assert.deepEqual(diff.removed, ['ja']);
    assert.deepEqual(diff.unchanged, ['en']);
    assert.equal(diff.hasChanges, true);

    const same = diffSubtitleTrackManifest(['en', 'off'], ['en']);
    assert.equal(same.hasChanges, false);
  });
});
