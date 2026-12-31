import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import type { SkipSegment } from '@openwebclient/data-types/media';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import {
  getPlayerPreferences,
  subscribePlayerPreferences,
  updatePlayerPreferences,
  type PlayerPreferences,
  type PlayerSkipMode,
} from '../sync/playerPreferences.ts';
import { classifySkipSegment, findActiveSkipSegment, formatSkipNoun, normalizeSkipSegments, skipSegmentKey } from '../sync/skipSegments.ts';
import { seekPlayerTo } from './playerSeek.ts';
import {
  emitSkipOutcome,
  recordSkipUndo,
  resolveSkipDuration,
  resolveSkipTarget,
  syncSkipItemContext,
} from './skipSegmentState.ts';

/** Evaluates timeupdate skip segments, handling auto-skip, item resets, and outro handoff. */
export const handleSkipTimeUpdate = (
  host: VideoPlayerHostLike,
  video: HTMLVideoElement,
  skippedSegmentKeys: Set<string>,
): { autoSkipped: boolean; activeSkipSegment: SkipSegment | null; positionSec: number; durationSec: number } => {
  syncSkipItemContext(host, skippedSegmentKeys);
  const positionSec = Number.isFinite(video.currentTime) ? video.currentTime : 0;
  const durationSec = resolveSkipDuration(host, video);
  const activeSeg = findActiveSkipSegment(normalizeSkipSegments(host._skipSegments ?? []), positionSec);
  const key = activeSeg ? skipSegmentKey(activeSeg) : '';

  if (activeSeg && host._autoSkipIntros && key && !skippedSegmentKeys.has(key)) {
    skippedSegmentKeys.add(key);
    const target = resolveSkipTarget(activeSeg, positionSec, durationSec);
    const { kind, prompt } = recordSkipUndo(host, activeSeg, positionSec, 'auto');
    video.currentTime = target;
    host._state = {
      ...host._state,
      positionSec: target,
      durationSec: durationSec > 0 ? durationSec : host._state.durationSec,
      activeSkipSegment: null,
      ...(kind === 'outro' ? { status: 'ended', loadingState: 'idle' as const } : {}),
    };

    host.updateTimeline();
    host.updateStatusAndButtons();
    emitSkipOutcome(host, activeSeg, kind, prompt, 'auto', target);
    return { autoSkipped: true, activeSkipSegment: null, positionSec: target, durationSec };
  }

  return { autoSkipped: false, activeSkipSegment: activeSeg, positionSec, durationSec };
};

/** Performs a manual skip for the active segment and returns whether a valid segment was skipped. */
export const skipActiveSegmentManually = (host: VideoPlayerHostLike, video?: HTMLVideoElement | null): boolean => {
  const targetVideo = video ?? host._els?.video ?? null;
  const positionSec = targetVideo && Number.isFinite(targetVideo.currentTime)
    ? targetVideo.currentTime
    : host._state.positionSec || 0;
  const candidate = host._state.activeSkipSegment
    ?? findActiveSkipSegment(normalizeSkipSegments(host._skipSegments ?? []), positionSec);
  const segment = normalizeSkipSegments(candidate ? [candidate] : [])[0];
  if (!segment) return false;

  const durationSec = resolveSkipDuration(host, targetVideo);
  const target = resolveSkipTarget(segment, positionSec, durationSec);
  const { kind, prompt } = recordSkipUndo(host, segment, positionSec, 'manual');
  seekPlayerTo(host, target, { command: PLAYER_COMMAND.SKIP, markSeeking: true });
  host._state = {
    ...host._state,
    activeSkipSegment: null,
    durationSec: durationSec > 0 && !host._state.isLive ? durationSec : host._state.durationSec,
    ...(kind === 'outro' ? { status: 'ended', loadingState: 'idle' as const } : {}),
  };

  host.updateStatusAndButtons();
  emitSkipOutcome(host, segment, kind, prompt, 'manual', host._state.positionSec);
  return true;
};

/** Restores the playback position captured before the most recent skip. */
export const undoLastPlayerSkip = (host: VideoPlayerHostLike): boolean => {
  const last = host._lastSkip;
  if (!last) return false;

  host._lastSkip = null;
  host._skipStatusText = `Restored ${formatSkipNoun(last.segment)}`;
  const kind = classifySkipSegment(last.segment);

  const restored = seekPlayerTo(host, last.previousSec, {
    command: PLAYER_COMMAND.UNDO_SKIP,
    detail: { segment: last.segment, segmentType: kind },
    markSeeking: true,
  });
  if (host._state.status !== last.previousStatus) {
    host._state = { ...host._state, status: last.previousStatus };
    host.updateStatusAndButtons();
  }

  emitComponentEvent(host, 'sbc-skip-undo', {
    segment: last.segment,
    segmentType: kind,
    positionSec: restored,
    trigger: last.trigger,
  });
  return true;
};

/** Persists the auto/manual skip mode through the shared preferences store and emits a change event. */
export const setPlayerSkipMode = (host: VideoPlayerHostLike, mode: PlayerSkipMode): PlayerSkipMode => {
  host._autoSkipIntros = mode === 'auto';
  updatePlayerPreferences({ skipMode: mode });
  host.updateStatusAndButtons();
  emitComponentEvent(host, 'sbc-skip-mode-change', { skipMode: mode, autoSkipIntros: host._autoSkipIntros });
  return mode;
};

/** Toggles auto-skip vs manual prompts and persists the new mode. */
export const togglePlayerSkipMode = (host: VideoPlayerHostLike): PlayerSkipMode => {
  return setPlayerSkipMode(host, host._autoSkipIntros ? 'manual' : 'auto');
};

/** Keeps a mounted player synchronized with shared preference changes; returns an idempotent unbind. */
export const bindPlayerSkipPreferences = (host: VideoPlayerHostLike): () => void => {
  const apply = (prefs: PlayerPreferences): void => {
    const next = prefs.skipMode === 'auto';
    if (host._autoSkipIntros === next) return;
    host._autoSkipIntros = next;
    host.updateStatusAndButtons();
    emitComponentEvent(host, 'sbc-skip-mode-change', { skipMode: prefs.skipMode, autoSkipIntros: next });
  };
  apply(getPlayerPreferences());
  return subscribePlayerPreferences((prefs) => apply(prefs));
};

export { clearSkipTracking, getSkipUiState, resetSkipForMediaLoad } from './skipSegmentState.ts';
