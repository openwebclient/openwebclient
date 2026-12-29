import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  attemptAutoplayWithFallback,
  createGapJumpGuard,
  createStallWatchdog,
} from '#playback-core/playbackResilience';

describe('playbackResilience', () => {
  it('handles autoplay fallback to muted when unmuted play rejects', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('video:autoplay-blocked', () => events.push('blocked'));
    bus.on('video:autoplay-muted-fallback', () => events.push('muted'));

    let calls = 0;
    const video = {
      src: '',
      currentTime: 0,
      duration: 10,
      playbackRate: 1,
      muted: false,
      async play() {
        calls += 1;
        if (calls === 1) throw new DOMException('Not allowed', 'NotAllowedError');
      },
    };

    const res = await attemptAutoplayWithFallback(video, { eventBus: bus, fallbackMutedAutoplay: true });
    assert.equal(res.started, true);
    assert.equal(res.mutedFallback, true);
    assert.equal(video.muted, true);
    assert.deepEqual(events, ['blocked', 'muted']);
  });

  it('caps sliding-window gap jumps and manages stall watchdog timers', async () => {
    let clock = 1000;
    const guard = createGapJumpGuard({ maxJumps: 2, windowMs: 5000, now: () => clock });
    assert.equal(guard.allowJump(), true);
    assert.equal(guard.allowJump(), true);
    assert.equal(guard.allowJump(), false);
    clock += 6000;
    assert.equal(guard.allowJump(), true);
    guard.reset();

    let timedOutAt: number | null = null;
    const watchdog = createStallWatchdog({ timeoutMs: 5, onStallTimeout: (sec) => { timedOutAt = sec; } });
    watchdog.arm(42);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(timedOutAt, 42);
    watchdog.clear();
  });
});
