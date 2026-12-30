import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { attemptAutoplayWithFallback, createStallWatchdog } from '#playback-core/playbackResilience';

const makeVideo = (playImpl?: () => Promise<void>) => ({
  src: '',
  currentTime: 0,
  duration: 10,
  playbackRate: 1,
  muted: false,
  ...(playImpl ? { play: playImpl } : {}),
});

describe('attemptAutoplayWithFallback', () => {
  it('returns started=true with mutedFallback=false when unmuted play succeeds', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('video:autoplay-blocked', () => events.push('blocked'));

    const video = makeVideo(async () => undefined);
    const res = await attemptAutoplayWithFallback(video, { eventBus: bus, fallbackMutedAutoplay: true });

    assert.deepEqual(res, { started: true, mutedFallback: false, blockedReason: null });
    assert.equal(video.muted, false);
    assert.deepEqual(events, []);
  });

  it('returns started=false when video.play is missing', async () => {
    const video = makeVideo();
    const res = await attemptAutoplayWithFallback(video, { fallbackMutedAutoplay: true });
    assert.deepEqual(res, { started: false, mutedFallback: false, blockedReason: null });
  });

  it('emits blocked without muting when fallbackMutedAutoplay is disabled', async () => {
    const bus = createEventBus();
    const reasons: unknown[] = [];
    bus.on('video:autoplay-blocked', (p) => reasons.push(p));

    const video = makeVideo(async () => {
      throw new DOMException('Blocked', 'NotAllowedError');
    });
    const res = await attemptAutoplayWithFallback(video, { eventBus: bus, fallbackMutedAutoplay: false });

    assert.deepEqual(res, { started: false, mutedFallback: false, blockedReason: 'NotAllowedError' });
    assert.equal(video.muted, false);
    assert.deepEqual(reasons, [{ reason: 'NotAllowedError' }]);
  });

  it('falls back to muted play on NotAllowedError and emits muted-fallback event', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('video:autoplay-blocked', () => events.push('blocked'));
    bus.on('video:autoplay-muted-fallback', () => events.push('muted'));

    let calls = 0;
    const video = makeVideo(async () => {
      calls += 1;
      if (calls === 1) throw new DOMException('Not allowed', 'NotAllowedError');
    });

    const res = await attemptAutoplayWithFallback(video, { eventBus: bus, fallbackMutedAutoplay: true });
    assert.deepEqual(res, { started: true, mutedFallback: true, blockedReason: 'NotAllowedError' });
    assert.equal(video.muted, true);
    assert.deepEqual(events, ['blocked', 'muted']);
  });

  it('returns started=false when both unmuted and muted play reject', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('video:autoplay-blocked', () => events.push('blocked'));
    bus.on('video:autoplay-muted-fallback', () => events.push('muted'));

    const video = makeVideo(async () => {
      throw 'policy-locked';
    });
    const res = await attemptAutoplayWithFallback(video, { eventBus: bus, fallbackMutedAutoplay: true });

    assert.deepEqual(res, { started: false, mutedFallback: false, blockedReason: 'policy-locked' });
    assert.equal(video.muted, true);
    assert.deepEqual(events, ['blocked']);
  });
});

describe('createStallWatchdog', () => {
  it('ignores arm() when timeoutMs is zero or negative', async () => {
    let fired = false;
    const watchdog = createStallWatchdog({ timeoutMs: 0, onStallTimeout: () => { fired = true; } });
    watchdog.arm(12);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(fired, false);
  });

  it('keeps first armed time when arm() is called repeatedly, and cancels cleanly on clear()', async () => {
    const firedAt: number[] = [];
    const watchdog = createStallWatchdog({ timeoutMs: 10, onStallTimeout: (sec) => firedAt.push(sec) });

    watchdog.arm(42);
    watchdog.arm(99);
    await new Promise((r) => setTimeout(r, 25));
    assert.deepEqual(firedAt, [42]);

    // Cancelled before firing
    watchdog.arm(70);
    watchdog.clear();
    await new Promise((r) => setTimeout(r, 25));
    assert.deepEqual(firedAt, [42]);

    // Can re-arm after firing or clearing
    watchdog.arm(88);
    await new Promise((r) => setTimeout(r, 25));
    assert.deepEqual(firedAt, [42, 88]);
    watchdog.clear();
  });
});
