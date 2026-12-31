import type { SkipSegment } from '@openwebclient/data-types/media';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { SKIP_TRIGGER, type SkipTrigger, type SkipUiState, type VideoPlayerHostLike } from '../constants.ts';
import { SKIP_SEGMENT_KIND } from '../playerEnums.ts';
import { PLAYER_DOM_EVENT } from '../playerProtocol.ts';
import {
  classifySkipSegment,
  formatSkipNoun,
  formatSkipPrompt,
  normalizeSkipSegments,
  type SkipSegmentKind,
} from '../sync/skipSegments.ts';

/** Resolved segment metadata shared between skip execution and event emission. */
export interface SkipResolution {
  readonly kind: SkipSegmentKind;
  readonly prompt: string;
}

/** Creates an immutable skip UI snapshot for HUD sync and tests. */
export const getSkipUiState = (host: VideoPlayerHostLike): SkipUiState => {
  const last = host._lastSkip ?? null;
  return {
    skipMode: host._autoSkipIntros ? 'auto' : 'manual',
    canUndo: Boolean(last),
    statusText: host._skipStatusText ?? '',
  };
};

/** Clears per-skip tracking and undo state without removing the active segment list. */
export const clearSkipTracking = (host: VideoPlayerHostLike): void => {
  host._skippedSegmentKeys?.clear();
  host._lastSkip = null;
  host._skipStatusText = '';
};

/** Normalizes newly loaded segments and resets one-shot skip/undo state for the new media. */
export const resetSkipForMediaLoad = (host: VideoPlayerHostLike, segments: ReadonlyArray<SkipSegment>): void => {
  host._skipSegments = normalizeSkipSegments(segments);
  host._skippedSegmentKeys = new Set<string>();
  host._skipItemId = host._state.item?.id ?? null;
  host._lastSkip = null;
  host._skipStatusText = '';
};

/** Clears one-shot skip keys and undo state whenever the host item id changes. */
export const syncSkipItemContext = (host: VideoPlayerHostLike, skippedKeys: Set<string>): void => {
  const itemId = host._state.item?.id ?? null;
  if (host._skipItemId === undefined) {
    host._skipItemId = itemId;
    return;
  }
  if (host._skipItemId === itemId) return;
  host._skipItemId = itemId;
  skippedKeys.clear();

  host._lastSkip = null;
  host._skipStatusText = '';
};

/** Resolves finite media duration from the video element or host state. */
export const resolveSkipDuration = (host: VideoPlayerHostLike, video?: HTMLVideoElement | null): number => {
  if (video && Number.isFinite(video.duration) && video.duration > 0) return video.duration;
  return host._state.durationSec > 0 ? host._state.durationSec : 0;
};

/** Clamps a segment end target to duration without moving backward from the current playhead. */
export const resolveSkipTarget = (segment: SkipSegment, positionSec: number, durationSec: number): number => {
  const end = durationSec > 0 ? Math.min(segment.endSec, durationSec) : segment.endSec;
  return Math.max(positionSec, end);
};

/** Captures undo state and the polite live-status announcement before a skip seek. */
export const recordSkipUndo = (
  host: VideoPlayerHostLike,
  segment: SkipSegment,
  previousSec: number,
  trigger: SkipTrigger,
): SkipResolution => {
  const kind = classifySkipSegment(segment);
  const prompt = formatSkipPrompt(segment);
  host._lastSkip = {
    segment,
    previousSec: Number.isFinite(previousSec) ? Math.max(0, previousSec) : 0,
    previousStatus: host._state.status,
    trigger,
  };

  host._skipStatusText = `Skipped ${formatSkipNoun(segment)}`;
  return { kind, prompt };
};

/** Emits trigger-specific skip events plus outro end-of-episode handoff without auto-advancing. */
export const emitSkipOutcome = (
  host: VideoPlayerHostLike,
  segment: SkipSegment,
  kind: SkipSegmentKind,
  prompt: string,
  trigger: SkipTrigger,
  targetSec: number,
): void => {
  const detail = { segment, segmentType: kind, label: prompt, prompt, trigger, targetSec };
  if (trigger === SKIP_TRIGGER.AUTO) emitComponentEvent(host, PLAYER_DOM_EVENT.AUTO_SKIP, detail);
  else emitComponentEvent(host, PLAYER_DOM_EVENT.SKIP_SEGMENT, detail);
  if (kind !== SKIP_SEGMENT_KIND.OUTRO) return;

  const upNextItem = host._state.upNextItem ?? null;
  const autoplayNext = Boolean(host._autoplayNext ?? host._state.autoplayNext);
  emitComponentEvent(host, PLAYER_DOM_EVENT.SKIP_OUTRO, { ...detail, upNextItem, upNext: upNextItem, autoplayNext });

  emitComponentEvent(host, PLAYER_DOM_EVENT.ENDED, {
    positionSec: targetSec,
    durationSec: host._state.durationSec,
    isLive: Boolean(host._state.isLive),
    autoplayNext,
    reason: 'skip-outro',
    segment,
    upNextItem,
  });
};
