import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '@openwebclient/ui-player/constants';
import {
  normalizeBounds,
  readAdapterSeekBounds,
  readStateLiveBounds,
  readVideoSeekableBounds,
  resolveStateSeekBounds,
  toFinitePositive,
} from '@openwebclient/ui-player/controllers/playerSeekBounds';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('playerSeekBounds', () => {
  it('normalizes finite positive numbers, video seekable ranges, adapter ranges, and state bounds', () => {
    assert.equal(toFinitePositive(12), 12);
    assert.equal(toFinitePositive(0), null);
    assert.deepEqual(normalizeBounds(-5, 20), { start: 0, end: 20 });
    assert.equal(normalizeBounds(20, 10), null);

    const video = {
      currentTime: 15,
      seekable: {
        length: 2,
        start: (i: number) => (i === 0 ? 0 : 10),
        end: (i: number) => (i === 0 ? 5 : 40),
      },
    };
    assert.deepEqual(readVideoSeekableBounds(video), { start: 10, end: 40 });
    assert.deepEqual(readStateLiveBounds({ ...DEFAULT_PLAYER_STATE, isLive: true, seekableStartSec: 100, liveEdgeSec: 200 }), {
      start: 100,
      end: 200,
    });
    assert.deepEqual(resolveStateSeekBounds({ ...DEFAULT_PLAYER_STATE, durationSec: 90 }), { start: 0, end: 90 });

    const { el } = mountComponent(SbcVideoPlayer);
    Reflect.set(el, '_driver', {
      getActiveAdapter: () => ({ getSeekRange: () => ({ start: 50, end: 95 }) }),
      destroy() {},
    });
    assert.deepEqual(readAdapterSeekBounds(el), { start: 50, end: 95 });
    el.disconnectedCallback();
  });
});
