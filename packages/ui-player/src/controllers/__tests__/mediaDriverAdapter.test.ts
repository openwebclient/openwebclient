import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readVideoReadyState, syncDiscoveredMediaTracks, toVideoElementLike } from '@openwebclient/ui-player/controllers/mediaDriverAdapter';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { asDomDouble, MockElement, mountComponent } from '#test-harness';

describe('mediaDriverAdapter', () => {
  it('wraps HTMLVideoElement safely, reads readyState, and syncs discovered tracks', () => {
    const mockEl = new MockElement('video');
    Reflect.set(mockEl, 'readyState', 4);
    assert.equal(readVideoReadyState(mockEl), 4);
    assert.equal(readVideoReadyState(null), 0);

    const videoLike = toVideoElementLike(asDomDouble<HTMLVideoElement>(mockEl));
    assert.equal(videoLike.getMediaElement(), mockEl);
    videoLike.src = 'https://cdn.example.com/a.mp4';
    videoLike.currentTime = 12;
    assert.equal(mockEl.currentTime, 12);

    const { el } = mountComponent(SbcVideoPlayer);
    syncDiscoveredMediaTracks(
      el,
      asDomDouble<Parameters<typeof syncDiscoveredMediaTracks>[1]>({
        getAudioLanguages: () => ['ja-JP', 'en-US'],
        getTextTracks: () => [{ language: 'en-US' }, { language: 'und', originalTextId: 'CC1' }],
      }),
      false,
    );
    assert.deepEqual(el._state.audioTracks, ['ja-JP', 'en-US']);
    assert.ok(el._state.subtitleTracks.includes('CC1'));
    el.disconnectedCallback();
  });
});
