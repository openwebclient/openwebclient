import { isObjectLike } from '@openwebclient/ui-kit/dom-utils';
import type { PlayerViewState, VideoPlayerHostLike } from '../constants.ts';

/** Finite media timeline window `[start, end]` in presentation seconds. */
export interface SeekBounds {
  readonly start: number;
  readonly end: number;
}

interface SeekableLike {
  length?: number;
  start?(index: number): number;
  end?(index: number): number;
}

export const toFinitePositive = (value: unknown): number | null => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : null;
};

export const normalizeBounds = (startRaw: unknown, endRaw: unknown): SeekBounds | null => {
  const start = Number(startRaw);
  const end = Number(endRaw);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start: Math.max(0, start), end };
};

const isSeekableLike = (value: object): value is SeekableLike =>
  'length' in value || 'start' in value || 'end' in value;

const readSeekableObject = (video: unknown): SeekableLike | null => {
  if (!isObjectLike(video) || !('seekable' in video)) return null;
  const raw: unknown = video.seekable;
  if (!isObjectLike(raw)) return null;
  return isSeekableLike(raw) ? raw : null;
};

/** Reads the active `<video>` `seekable` ranges (containing range, else last available range). */
export const readVideoSeekableBounds = (video: unknown): SeekBounds | null => {
  const seekable = readSeekableObject(video);
  if (!seekable || typeof seekable.length !== 'number' || seekable.length <= 0) return null;

  const current = isObjectLike(video) ? Number(Reflect.get(video, 'currentTime')) : Number.NaN;
  if (Number.isFinite(current)) {
    for (let i = 0; i < seekable.length; i += 1) {
      const bounds = normalizeBounds(seekable.start?.(i), seekable.end?.(i));
      if (bounds && current >= bounds.start && current <= bounds.end) return bounds;
    }
  }

  const last = seekable.length - 1;
  return normalizeBounds(seekable.start?.(last), seekable.end?.(last));
};

/** Reads the adaptive engine's authoritative `seekRange()` (live DVR window or VOD presentation range). */
export const readAdapterSeekBounds = (host: VideoPlayerHostLike): SeekBounds | null => {
  const adapter = host._driver?.getActiveAdapter?.();
  const range = adapter?.getSeekRange?.();
  if (!range) return null;
  return normalizeBounds(range.start, range.end);
};

/** Reads live bounds previously synced from the driver/video `.seekable` into player state. */
export const readStateLiveBounds = (state: PlayerViewState): SeekBounds | null => {
  if (!state.isLive) return null;
  const edge = Number(state.liveEdgeSec);
  const startRaw = Number(state.seekableStartSec);
  const start = Number.isFinite(startRaw) && startRaw >= 0 ? startRaw : 0;
  if (!Number.isFinite(edge) || edge <= start) return null;
  return { start, end: edge };
};

/** Resolves the timeline bounds represented by persisted player state (used by `syncTimeline`). */
export const resolveStateSeekBounds = (state: PlayerViewState): SeekBounds | null => {
  const live = readStateLiveBounds(state);
  if (live) return live;
  const duration = toFinitePositive(state.durationSec);
  return duration === null ? null : { start: 0, end: duration };
};
