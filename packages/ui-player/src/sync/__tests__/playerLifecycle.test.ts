import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '@openwebclient/ui-player/constants';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mergeVideoPlayerState, resetVideoPlayerHost } from '@openwebclient/ui-player/sync/playerLifecycle';
import { mountComponent } from '#test-harness';

describe('playerLifecycle', () => {
  it('merges state while locking resolved VOD duration and resets host resources cleanly', () => {
    const merged = mergeVideoPlayerState(
      DEFAULT_PLAYER_STATE,
      { durationSec: 999, subtitleTracks: ['off', 'fr-FR'] },
      { autoplayNext: true, frameRate: 24, resolvedDurationSec: 45, streamTextTracks: ['en-US'] },
    );
    assert.equal(merged.durationSec, 45);
    assert.equal(merged.autoplayNext, true);
    assert.deepEqual(merged.subtitleTracks, ['off', 'en-US', 'fr-FR']);

    const { el } = mountComponent(SbcVideoPlayer);
    let destroyed = 0;
    Reflect.set(el, '_driver', { destroy: () => { destroyed += 1; } });
    el._resolvedMediaDurationSec = 45;
    el._cues = [{ id: 'c-1', startSec: 0, endSec: 2, text: 'hi' }];
    resetVideoPlayerHost(el);
    assert.equal(el._resolvedMediaDurationSec, 0);
    assert.equal(el._cues.length, 0);
    assert.equal(destroyed, 1);
    el.disconnectedCallback();
  });
});
