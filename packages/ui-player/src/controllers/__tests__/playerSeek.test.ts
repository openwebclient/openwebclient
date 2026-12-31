import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import {
  clampSeekTarget,
  isMediaAvailable,
  resolveSeekBounds,
  seekPlayerTo,
  syncLiveSeekBounds,
} from '#player/controllers/playerSeek';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('playerSeek', () => {
  it('resolves bounds, clamps seek targets, checks media availability, and emits seek actions', () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    assert.equal(isMediaAvailable(el._els.video, el), false);

    Reflect.set(el._els.video, 'src', 'https://cdn.example.com/vod.mp4');
    Reflect.set(el._els.video, 'duration', 100);
    el._state = { ...el._state, durationSec: 100 };
    assert.equal(isMediaAvailable(el._els.video, el), true);
    assert.deepEqual(resolveSeekBounds(el), { start: 0, end: 100 });
    assert.equal(clampSeekTarget(el, 150), 100);

    const moved = seekPlayerTo(el, 42, { command: PLAYER_COMMAND.SEEK, markSeeking: true });
    assert.equal(moved, 42);
    assert.equal(el._els.video.currentTime, 42);
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['positionSec'] === 42));

    el._state = { ...el._state, isLive: true };
    Reflect.set(el, '_driver', {
      getActiveAdapter: () => ({ getSeekRange: () => ({ start: 500, end: 600 }) }),
      getQos: () => ({}),
      destroy() {},
    });
    assert.equal(syncLiveSeekBounds(el), true);
    assert.equal(clampSeekTarget(el, 10), 500);
    el.disconnectedCallback();
  });
});
