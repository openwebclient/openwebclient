import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergePlayerViewState } from '../playerStateMerge.ts';

describe('app-kit/player/playerStateMerge', () => {
  it('returns next directly when streamLoaded is false', () => {
    const next = { status: 'idle', positionSec: 0, durationSec: 120, audioTracks: ['en'], subtitleTracks: ['off'] };
    const merged = mergePlayerViewState(
      next,
      { positionSec: 45, durationSec: 200, audioTracks: ['jp'], subtitleTracks: ['en'], status: 'playing' },
      false,
    );
    assert.deepEqual(merged, next);
  });

  it('preserves live playhead, tracks, status, loadingState, and autoplayBlocked when streamLoaded is true', () => {
    const next = { status: 'idle', positionSec: 0, durationSec: 100, audioTracks: ['Default'], subtitleTracks: ['off'] };
    const merged = mergePlayerViewState(
      next,
      {
        positionSec: 42,
        durationSec: 360,
        audioTracks: ['en-US', 'ja-JP'],
        subtitleTracks: ['off', 'en'],
        status: 'paused',
        loadingState: 'ready',
        autoplayBlocked: true,
      },
      true,
    );
    assert.equal(merged.positionSec, 42);
    assert.equal(merged.durationSec, 360);
    assert.equal(merged.status, 'paused');
    assert.equal(merged.loadingState, 'ready');
    assert.equal(merged.autoplayBlocked, true);
    assert.deepEqual(merged.audioTracks, ['en-US', 'ja-JP']);
  });
});
