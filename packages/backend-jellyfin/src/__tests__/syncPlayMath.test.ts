import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeExpectedPositionSec,
  parseSyncPlaySocketPayload,
  reconcileSyncPlayState,
} from '#jellyfin/syncplay/math';

describe('syncPlayMath', () => {
  it('should project When UTC elapsed position and choose none vs playback-rate vs seek', () => {
    const whenIso = '2026-06-01T12:00:00.000Z';
    const nowMs = Date.parse('2026-06-01T12:00:02.000Z'); // +2s elapsed

    const proj = computeExpectedPositionSec({
      positionTicks: 100_000_000, // 10s
      whenIso,
      state: 'Playing',
      nowMs,
    });
    assert.equal(proj.expectedPositionSec, 12);
    assert.equal(proj.elapsedSinceWhenMs, 2000);

    // Within driftThresholdMs (350ms) -> no seek/rate adjustment
    const inSync = reconcileSyncPlayState(
      { kind: 'GroupUpdate', targetState: 'Playing', positionTicks: 100_000_000, whenIso },
      { localPositionSec: 11.85, localPaused: false, nowMs },
      { driftThresholdMs: 350, hardSeekThresholdMs: 2000 },
    );
    assert.equal(inSync.action, 'none');
    assert.equal(inSync.playbackRate, 1);
    assert.equal(inSync.seekToSec, null);

    // Moderate drift (800ms > 350ms and < 2000ms) -> smooth playback-rate speedup
    const softCatchup = reconcileSyncPlayState(
      { kind: 'GroupUpdate', targetState: 'Playing', positionTicks: 100_000_000, whenIso },
      { localPositionSec: 11.2, localPaused: false, nowMs },
      { driftThresholdMs: 350, hardSeekThresholdMs: 2000, maxPlaybackRateDelta: 0.08 },
    );
    assert.equal(softCatchup.action, 'playback-rate');
    assert.ok(softCatchup.playbackRate > 1 && softCatchup.playbackRate <= 1.08);
    assert.equal(softCatchup.seekToSec, null);

    // Large drift (3500ms >= 2000ms) or explicit Seek -> hard seek
    const hardSeek = reconcileSyncPlayState(
      { kind: 'Seek', targetState: 'Playing', positionTicks: 300_000_000, whenIso },
      { localPositionSec: 12, localPaused: false, nowMs },
      { driftThresholdMs: 350, hardSeekThresholdMs: 2000 },
    );
    assert.equal(hardSeek.action, 'seek');
    assert.equal(hardSeek.seekToSec, 32);
    assert.equal(hardSeek.playbackRate, 1);
  });

  it('should parse SyncPlayCommand and SyncPlayGroupUpdate frames for PlayPause, Seek, and Buffering', () => {
    const pauseEvt = parseSyncPlaySocketPayload('SyncPlayCommand', {
      GroupId: 'g-1',
      Command: 'Pause',
      PositionTicks: 50_000_000,
      When: '2026-06-01T12:00:00.000Z',
    });
    assert.equal(pauseEvt?.kind, 'PlayPause');
    assert.equal(pauseEvt?.targetState, 'Paused');

    const bufEvt = parseSyncPlaySocketPayload('SyncPlayGroupUpdate', {
      GroupId: 'g-1',
      Type: 'StateUpdate',
      Data: { State: 'Waiting', PositionTicks: 50_000_000, Participants: ['u-1', 'u-2'] },
    });
    assert.equal(bufEvt?.kind, 'Buffering');
    assert.equal(bufEvt?.targetState, 'Buffering');
    assert.deepEqual(bufEvt?.participants, ['u-1', 'u-2']);

    const plan = reconcileSyncPlayState(bufEvt!, { localPositionSec: 5, localPaused: false });
    assert.equal(plan.action, 'buffer-wait');
    assert.equal(plan.shouldPause, true);
  });
});
