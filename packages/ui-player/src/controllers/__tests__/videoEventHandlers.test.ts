import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  handleVideoBuffering,
  handleVideoEnded,
  handleVideoError,
  handleVideoPlayState,
  handleVideoTimeUpdate,
  syncAuthoritativeDuration,
} from '@openwebclient/ui-player/controllers/videoEventHandlers';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('videoEventHandlers', () => {
  it('handles timeupdate, auto-skip intro segments, duration sync, buffering, play, ended, and errors', () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    Reflect.set(el._els.video, 'duration', 240);
    el._els.video.currentTime = 15;
    el._skipSegments = [{ label: 'Intro', startSec: 10, endSec: 30 }];
    el._autoSkipIntros = true;

    syncAuthoritativeDuration(el, el._els.video);
    assert.equal(el._state.durationSec, 240);

    handleVideoTimeUpdate(el, el._els.video, new Set());
    assert.equal(el._els.video.currentTime, 30);
    assert.ok(dispatched.some((e) => e.type === 'sbc-auto-skip'));

    handleVideoBuffering(el);
    assert.equal(el._state.status, 'buffering');

    handleVideoPlayState(el, 'playing', true);
    assert.equal(el._state.status, 'playing');
    assert.equal(el._state.loadingState, 'idle');

    Reflect.set(el._els.video, 'error', { code: 2, message: 'Network stalled' });
    handleVideoError(el, el._els.video);
    assert.equal(el._errorMessage, 'Network stalled');

    handleVideoEnded(el);
    assert.equal(el._state.status, 'ended');
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-ended'));
    el.disconnectedCallback();
  });
});
