import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInitialPlaybackState, createTrickplayIndex } from '#src/playback/initialState';

describe('playback/initialState', () => {
  it('resolves trickplay cues by positionSec and constructs initial playback state', () => {
    const trick = createTrickplayIndex([
      { startSec: 0, endSec: 10, url: '/thumb-0.jpg' },
      { startSec: 10, endSec: 20, url: '/thumb-1.jpg' },
    ]);
    assert.equal(trick.getThumbnailAt(15)?.['url'], '/thumb-1.jpg');
    assert.equal(trick.getThumbnailAt(25), null);

    const state = createInitialPlaybackState({
      playbackProfile: {
        maxBitrateKbps: 6000,
        bufferGoalSec: 12,
        gapJumpToleranceSec: 0.8,
        lowMemoryMode: true,
        reduceVideoMemory: false,
        legacyDeviceCompatibility: true,
        adVideoFormats: ['mp4'],
        adVideoMaxResolution: 720,
        adVideoMaxBitrate: 4000,
        drmSystems: ['com.widevine.alpha'],
      },
    });
    assert.equal(state.status, 'idle');
    assert.equal(state.hardwareConfig.maxBitrateKbps, 6000);
    assert.equal(state.hardwareConfig.lowMemoryMode, true);
  });
});
