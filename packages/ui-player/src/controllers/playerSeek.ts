import { PLAYBACK_STATUS, PLAYER_COMMAND, type PlayerCommand } from '@openwebclient/data-types/player';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { LOADING_STATE, type LoadingState, type VideoPlayerHostLike } from '../constants.ts';
import { PLAYER_DOM_EVENT } from '../playerProtocol.ts';
import {
  readAdapterSeekBounds,
  readStateLiveBounds,
  readVideoSeekableBounds,
  toFinitePositive,
  type SeekBounds,
} from './playerSeekBounds.ts';

export { resolveStateSeekBounds, type SeekBounds } from './playerSeekBounds.ts';

/** Options controlling state sync and emitted event payload for a player seek. */
export interface PlayerSeekOptions {
  command?: PlayerCommand;
  detail?: Record<string, unknown>;
  pause?: boolean;
  markSeeking?: boolean;
}

/** Resolves the effective `[start, end]` seekable range with safe fallbacks for live and VOD. */
export const resolveSeekBounds = (host: VideoPlayerHostLike): SeekBounds | null => {
  const adapter = readAdapterSeekBounds(host);
  if (adapter) return adapter;

  const seekable = readVideoSeekableBounds(host._els?.video);
  if (seekable) return seekable;

  const live = readStateLiveBounds(host._state);
  if (live) return live;
  if (host._state.isLive) return null;

  const duration = toFinitePositive(host._els?.video?.duration) ?? toFinitePositive(host._state.durationSec);
  return duration === null ? null : { start: 0, end: duration };
};

/** Refreshes `liveEdgeSec` / `seekableStartSec` from Shaka `seekRange()` or `<video>.seekable`. */
export const syncLiveSeekBounds = (host: VideoPlayerHostLike): boolean => {
  if (!host._state.isLive) return false;

  const bounds = readAdapterSeekBounds(host) ?? readVideoSeekableBounds(host._els?.video);
  if (!bounds) return false;
  if (host._state.liveEdgeSec === bounds.end && host._state.seekableStartSec === bounds.start) return false;

  host._state = { ...host._state, liveEdgeSec: bounds.end, seekableStartSec: bounds.start };
  return true;
};

/** Clamps a seek target to the active seekable window so live scrubs cannot land outside DVR bounds. */
export const clampSeekTarget = (host: VideoPlayerHostLike, targetSec: number): number => {
  if (host._state.isLive) syncLiveSeekBounds(host);

  const raw = Number.isFinite(Number(targetSec)) ? Math.max(0, Number(targetSec)) : 0;
  const bounds = resolveSeekBounds(host);
  if (!bounds) {
    if (host._state.isLive) {
      const current = Number(host._els?.video?.currentTime);
      return Number.isFinite(current) && current > 0 ? current : Math.max(0, host._state.positionSec || 0);
    }
    return raw;
  }

  const min = host._state.isLive ? Math.max(0, bounds.start) : 0;
  return Math.max(min, Math.min(bounds.end, raw));
};

/** Returns whether the element has an active media source or live/VOD session ready for transport actions. */
export const isMediaAvailable = (video: HTMLVideoElement, host: VideoPlayerHostLike): boolean => {
  return Boolean(
    host._hasMediaSource ||
      host._driver ||
      video.currentSrc ||
      video.src ||
      host._state.isLive ||
      host._state.durationSec > 0 ||
      host._state.status === PLAYBACK_STATUS.PLAYING ||
      host._state.status === PLAYBACK_STATUS.PAUSED,
  );
};

/** Applies a clamped seek to `<video>` and player state, shows seeking feedback, and emits `sbc-player-action`. */
export const seekPlayerTo = (host: VideoPlayerHostLike, targetSec: number, options: PlayerSeekOptions = {}): number => {
  const clamped = clampSeekTarget(host, targetSec);
  const video = host._els?.video;
  const previousSec = Number(video?.currentTime);
  const moved = !Number.isFinite(previousSec) || Math.abs(previousSec - clamped) > 0.01;

  if (video && moved) {
    try {
      video.currentTime = clamped;
    } catch (err) {
      if (!err) return clamped;
    }
  }

  const nextStatus = options.pause ? PLAYBACK_STATUS.PAUSED : host._state.status;
  const currentLoading: LoadingState = host._state.loadingState ?? LOADING_STATE.IDLE;
  const seekingRequested =
    Boolean(options.markSeeking) && moved && host._state.status !== PLAYBACK_STATUS.AD_BREAK && nextStatus !== PLAYBACK_STATUS.ENDED;

  let loadingState: LoadingState = currentLoading;
  if (seekingRequested) loadingState = currentLoading === LOADING_STATE.LOADING ? LOADING_STATE.LOADING : LOADING_STATE.SEEKING;
  else if (currentLoading === LOADING_STATE.SEEKING) loadingState = LOADING_STATE.IDLE;

  host._state = { ...host._state, positionSec: clamped, status: nextStatus, loadingState };
  host.updateTimeline();
  host.updateStatusAndButtons();
  host.updateCaption();
  emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, {
    command: options.command ?? PLAYER_COMMAND.SEEK,
    positionSec: clamped,
    ...(options.detail ?? {}),
  });
  return clamped;
};
