import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '@openwebclient/ui-player/constants';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { syncSelectOptions, syncTrackSelectors } from '@openwebclient/ui-player/sync/playerTrackSelectors';
import { mountComponent } from '#test-harness';

describe('playerTrackSelectors', () => {
  it('syncs audio/subtitle selector signatures and disables single-track or trackless controls', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;

    syncTrackSelectors(els, {
      ...DEFAULT_PLAYER_STATE,
      audioTracks: ['en-US', 'ja-JP'],
      audioTrack: 'ja-JP',
      subtitleTracks: ['off'],
      subtitleTrack: 'off',
    });
    assert.equal(els.selAudio.getAttribute('data-sig'), 'en-US|ja-JP');
    assert.equal(els.selAudio.value, 'ja-JP');
    assert.equal(els.selAudio.disabled, false);
    assert.equal(els.selSub.disabled, true);

    syncSelectOptions(els.selSub, ['off', 'en-US'], 'en-US', 'CC');
    assert.equal(els.selSub.getAttribute('data-sig'), 'off|en-US');
    assert.equal(els.selSub.value, 'en-US');
    el.disconnectedCallback();
  });
});
