import { mapGroupRecordToEvent, parseSyncPlaySocketPayload } from './parse.ts';
import type {
  SyncPlayClockSnapshot,
  SyncPlayIncomingEvent,
  SyncPlayReconcileConfig,
  SyncPlayReconcilePlan,
  SyncPlayTransportState,
} from './types.ts';

export const TICKS_PER_SECOND = 10_000_000;
export const DEFAULT_DRIFT_THRESHOLD_MS = 350;
export const DEFAULT_HARD_SEEK_THRESHOLD_MS = 2000;
export const DEFAULT_MAX_PLAYBACK_RATE_DELTA = 0.08;

export { mapGroupRecordToEvent, parseSyncPlaySocketPayload };

/** Projects target playback position (in seconds) using `PositionTicks` and `When` UTC timestamp. */
export const computeExpectedPositionSec = ({
  positionTicks = 0,
  whenIso,
  state,
  nowMs = Date.now(),
  serverClockOffsetMs = 0,
}: {
  positionTicks?: number;
  whenIso?: string | null;
  state: SyncPlayTransportState;
  nowMs?: number;
  serverClockOffsetMs?: number;
}): { expectedPositionSec: number; elapsedSinceWhenMs: number } => {
  const baseSec = Math.max(0, positionTicks / TICKS_PER_SECOND);
  if (state !== 'Playing' || !whenIso) return { expectedPositionSec: baseSec, elapsedSinceWhenMs: 0 };

  const whenMs = Date.parse(whenIso);
  if (!Number.isFinite(whenMs)) return { expectedPositionSec: baseSec, elapsedSinceWhenMs: 0 };

  const elapsedMs = nowMs + serverClockOffsetMs - whenMs;
  return { expectedPositionSec: elapsedMs > 0 ? baseSec + elapsedMs / 1000 : baseSec, elapsedSinceWhenMs: elapsedMs };
};

/** Computes a deterministic Seek vs. PlaybackRate correction plan against `driftThresholdMs`. */
export const reconcileSyncPlayState = (
  event: SyncPlayIncomingEvent,
  clock: SyncPlayClockSnapshot,
  config: SyncPlayReconcileConfig = {},
): SyncPlayReconcilePlan => {
  const driftThresholdMs = config.driftThresholdMs ?? DEFAULT_DRIFT_THRESHOLD_MS;
  const hardSeekThresholdMs = Math.max(driftThresholdMs, config.hardSeekThresholdMs ?? DEFAULT_HARD_SEEK_THRESHOLD_MS);
  const maxRateDelta = config.maxPlaybackRateDelta ?? DEFAULT_MAX_PLAYBACK_RATE_DELTA;
  const targetState = event.targetState ?? (event.kind === 'Buffering' ? 'Buffering' : 'Playing');

  const { expectedPositionSec, elapsedSinceWhenMs } = computeExpectedPositionSec({
    positionTicks: event.positionTicks ?? 0,
    whenIso: event.whenIso ?? null,
    state: targetState,
    ...(clock.nowMs !== undefined ? { nowMs: clock.nowMs } : {}),
    ...(clock.serverClockOffsetMs !== undefined ? { serverClockOffsetMs: clock.serverClockOffsetMs } : {}),
  });

  const targetPositionSec = Number(expectedPositionSec.toFixed(3));
  const driftMs = Math.round((expectedPositionSec - clock.localPositionSec) * 1000);
  const absDrift = Math.abs(driftMs);
  const base = {
    kind: event.kind, groupId: event.groupId ?? null, playlistItemId: event.playlistItemId ?? null,
    targetState, targetPositionSec, elapsedSinceWhenMs, driftMs,
  };

  if (targetState === 'Buffering') {
    return {
      ...base, action: 'buffer-wait', seekToSec: absDrift > driftThresholdMs ? targetPositionSec : null,
      playbackRate: 1, shouldPause: !clock.localPaused, shouldPlay: false, reason: event.reason ?? 'Group buffering',
    };
  }

  if (targetState === 'Paused' || targetState === 'Idle') {
    const needsSeek = absDrift > driftThresholdMs;
    return {
      ...base, action: needsSeek ? 'seek' : (clock.localPaused ? 'none' : 'pause'),
      seekToSec: needsSeek ? targetPositionSec : null, playbackRate: 1,
      shouldPause: !clock.localPaused, shouldPlay: false, reason: event.reason ?? 'Group paused',
    };
  }

  let action: SyncPlayReconcilePlan['action'] = clock.localPaused ? 'play' : 'none';
  let seekToSec: number | null = null;
  let playbackRate = 1;

  if ((event.kind === 'Seek' && absDrift > driftThresholdMs) || absDrift >= hardSeekThresholdMs) {
    action = 'seek';
    seekToSec = targetPositionSec;
  } else if (absDrift > driftThresholdMs) {
    action = 'playback-rate';
    const ratio = Math.min(1, absDrift / hardSeekThresholdMs);
    playbackRate = Number((1 + (driftMs > 0 ? 1 : -1) * ratio * maxRateDelta).toFixed(3));
  }

  return { ...base, action, seekToSec, playbackRate, shouldPause: false, shouldPlay: clock.localPaused, reason: event.reason ?? 'Group playing' };
};
