import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  handleVideoBuffering,
  handleVideoEnded,
  handleVideoError,
  handleVideoPlayState,
  handleVideoTimeUpdate,
  syncAuthoritativeDuration,
} from '#player/controllers/videoEventHandlers';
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

  it('clears buffering loadingState and transitions buffering -> playing on timeupdate when playback advances', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    el._state = { ...el._state, status: 'buffering', loadingState: 'buffering', positionSec: 10 };
    Reflect.set(el._els.video, 'paused', false);
    Reflect.set(el._els.video, 'ended', false);
    Reflect.set(el._els.video, 'readyState', 3);
    el._els.video.currentTime = 11;

    handleVideoTimeUpdate(el, el._els.video, new Set());
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(el._state.status, 'playing');
    assert.ok(el._els.loadingOverlay);
    assert.equal(el._els.loadingOverlay.style.display, 'none');

    // Spurious stalled event while readyState >= 3 && !paused must not trap overlay in buffering
    handleVideoBuffering(el, el._els.video, true);
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(el._state.status, 'playing');
    el.disconnectedCallback();
  });
});
