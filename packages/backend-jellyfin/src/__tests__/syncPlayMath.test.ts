import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeExpectedPositionSec,
  mapGroupRecordToEvent,
  parseSyncPlaySocketPayload,
  reconcileSyncPlayState,
} from '#jellyfin/syncplay/math';
import {
  JELLYFIN_SYNCPLAY_MESSAGE_TYPE,
  JELLYFIN_SYNCPLAY_STATE_TOKEN,
  SYNCPLAY_COMMAND_REGISTRY,
  SYNCPLAY_EVENT_KIND,
  SYNCPLAY_EVENT_REASON,
  SYNCPLAY_GROUP_STATE_REGISTRY,
  SYNCPLAY_RECONCILE_ACTION,
  SYNCPLAY_TRANSPORT_STATE,
} from '#jellyfin/syncplay/constants';
import type {
  SyncPlayEventKind,
  SyncPlayReconcileAction,
  SyncPlayTransportState,
} from '#jellyfin/syncplay/types';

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

  it('freezes SyncPlay command/state registries and handles unknown or prototype keys safely', () => {
    assert.equal(Object.isFrozen(JELLYFIN_SYNCPLAY_MESSAGE_TYPE), true);
    assert.equal(Object.isFrozen(JELLYFIN_SYNCPLAY_STATE_TOKEN), true);
    assert.equal(Object.isFrozen(SYNCPLAY_EVENT_REASON), true);
    assert.equal(Object.isFrozen(SYNCPLAY_COMMAND_REGISTRY), true);
    assert.equal(Object.isFrozen(SYNCPLAY_GROUP_STATE_REGISTRY), true);
    assert.equal(Object.isFrozen(SYNCPLAY_EVENT_KIND), true);
    assert.equal(Object.isFrozen(SYNCPLAY_RECONCILE_ACTION), true);
    assert.equal(Object.isFrozen(SYNCPLAY_TRANSPORT_STATE), true);

    const derivedKind: SyncPlayEventKind = SYNCPLAY_EVENT_KIND.GROUP_UPDATE;
    const derivedState: SyncPlayTransportState = SYNCPLAY_TRANSPORT_STATE.PLAYING;
    const derivedAction: SyncPlayReconcileAction = SYNCPLAY_RECONCILE_ACTION.SEEK;
    assert.equal(derivedKind, 'GroupUpdate');
    assert.equal(derivedState, 'Playing');
    assert.equal(derivedAction, 'seek');

    assert.equal(
      SYNCPLAY_GROUP_STATE_REGISTRY[JELLYFIN_SYNCPLAY_STATE_TOKEN.PLAYING],
      SYNCPLAY_TRANSPORT_STATE.PLAYING,
    );
    assert.equal(
      SYNCPLAY_GROUP_STATE_REGISTRY[JELLYFIN_SYNCPLAY_STATE_TOKEN.PAUSED],
      SYNCPLAY_TRANSPORT_STATE.PAUSED,
    );

    const groupUpdate = parseSyncPlaySocketPayload(JELLYFIN_SYNCPLAY_MESSAGE_TYPE.GROUP_UPDATE, {
      GroupId: 'g-1',
      Data: { State: 'Playing' },
    });
    assert.equal(groupUpdate?.reason, SYNCPLAY_EVENT_REASON.GROUP_UPDATE);

    const recovered = mapGroupRecordToEvent({ GroupId: 'g-1', State: 'Paused' });
    assert.equal(recovered?.reason, SYNCPLAY_EVENT_REASON.RECONNECT_RECOVERY);

    const protoCmd = parseSyncPlaySocketPayload(JELLYFIN_SYNCPLAY_MESSAGE_TYPE.COMMAND, {
      GroupId: 'g-1',
      Command: 'toString',
    });
    assert.equal(protoCmd?.kind, SYNCPLAY_EVENT_KIND.PLAY_PAUSE);
    assert.equal(protoCmd?.targetState, SYNCPLAY_TRANSPORT_STATE.PAUSED);

    const protoState = parseSyncPlaySocketPayload(JELLYFIN_SYNCPLAY_MESSAGE_TYPE.GROUP_UPDATE, {
      GroupId: 'g-1',
      Data: { State: 'constructor' },
    });
    assert.equal(protoState?.targetState, SYNCPLAY_TRANSPORT_STATE.IDLE);
  });
});
