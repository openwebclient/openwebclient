import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createQosTracker } from '#playback-core/qosTracker';

describe('createQosTracker', () => {
  it('tracks startup latency, gap jumps, stalls, and recovery events', () => {
    const bus = createEventBus();
    const seen: string[] = [];
    bus.on('playback:gap-jumped', () => seen.push('gap'));
    bus.on('playback:stall', () => seen.push('stall'));
    bus.on('playback:recovered', () => seen.push('recovered'));

    const tracker = createQosTracker({ eventBus: bus });
    tracker.markLoadStart();
    tracker.setActiveEngine('shaka');
    tracker.recordGapJump(1.0, 1.42);
    tracker.recordWaiting();
    tracker.recordPlaying();

    const snap = tracker.snapshot();
    assert.equal(snap.activeEngine, 'shaka');
    assert.equal(snap.gapJumpCount, 1);
    assert.equal(snap.rebufferCount, 1);
    assert.ok(snap.startupTimeMs !== null);
    assert.deepEqual(seen, ['gap', 'stall', 'recovered']);
  });
});
