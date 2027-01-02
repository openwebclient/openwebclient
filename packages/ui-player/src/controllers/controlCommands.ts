import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { updatePlayerPreferences } from '../sync/playerPreferences.ts';
import { closeSettingsMenu } from '../sync/overlays/settingsMenuState.ts';
import { PLAYER_DOM_EVENT, PLAYER_THRESHOLDS } from '../playerProtocol.ts';
import { formatTimecode, type PlayerElements } from '../template.ts';
import { isMediaAvailable, resolveSeekBounds, seekPlayerTo } from './playerSeek.ts';
import { skipActiveSegmentManually, togglePlayerSkipMode, undoLastPlayerSkip } from './skipSegmentController.ts';

const resolveEffectiveDuration = (video: HTMLVideoElement, host: VideoPlayerHostLike): number => {
  if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;
  if (host._resolvedMediaDurationSec && host._resolvedMediaDurationSec > 0) return host._resolvedMediaDurationSec;
  return host._state.durationSec > 0 ? host._state.durationSec : 0;
};

/** Updates the `.bif` trickplay thumbnail preview during timeline scrubbing. */
export const updatePlayerScrubPreview = (host: VideoPlayerHostLike, els: PlayerElements, targetSec: number): void => {
  const frame = host._bif?.getFrameAt(targetSec);
  if (!frame) return;

  const thumbUrl = host._bifPreview.getFrameUrl(frame);
  els.scrubPreview.style.display = 'block';
  if (els.scrubThumb) {
    els.scrubThumb.hidden = !thumbUrl;
    els.scrubThumb.style.display = thumbUrl ? 'block' : 'none';
    if (thumbUrl) els.scrubThumb.src = thumbUrl;
    else els.scrubThumb.removeAttribute?.('src');
  }

  const text = `Trickplay Frame #${frame.index} @ ${formatTimecode(frame.timestampSec)} (${frame.length}B)`;
  if (els.scrubLabel) els.scrubLabel.textContent = text;
  else els.scrubPreview.textContent = text;
};

/** Dispatches a single `[data-cmd]` button command on `<sbc-video-player>`. */
export const executePlayerButtonCommand = (
  host: VideoPlayerHostLike,
  els: PlayerElements,
  cmd: string | null,
): void => {
  const { video } = els;

  if (cmd === PLAYER_COMMAND.RETRY_STREAM) {
    emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: cmd });
    if (host._lastLoadMediaOptions && typeof host.loadMedia === 'function') {
      void host.loadMedia(host._lastLoadMediaOptions);
    }
    return;
  }

  if (cmd === PLAYER_COMMAND.DISMISS_UPNEXT) {
    host._dismissedUpNextKey = `${host._state.item?.id ?? ''}::${host._state.upNextItem?.id ?? ''}`;
    host.updateBanners();
    emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: cmd });
    return;
  }

  if (cmd === 'toggle-autoplay') {
    const nextAuto = !Boolean(host._autoplayNext ?? host._state.autoplayNext);
    host._autoplayNext = nextAuto;
    updatePlayerPreferences({ autoplayNext: nextAuto });

    host._state = { ...host._state, autoplayNext: nextAuto };
    host.updateStatusAndButtons();
    emitComponentEvent(host, PLAYER_DOM_EVENT.AUTOPLAY_CHANGE, { autoplayNext: nextAuto });
    return;
  }
  if (cmd === 'toggle-skip-mode') {
    togglePlayerSkipMode(host);
    return;
  }
  if (cmd === PLAYER_COMMAND.UNDO_SKIP && undoLastPlayerSkip(host)) return;

  if (cmd === PLAYER_COMMAND.TOGGLE_PLAY && (video.src || host._driver)) {
    closeSettingsMenu(els);
    if (video.paused) void video.play?.().catch(() => false);
    else video.pause?.();
  } else if (cmd === PLAYER_COMMAND.SEEK_BACK || cmd === PLAYER_COMMAND.SEEK_FORWARD) {
    if (!isMediaAvailable(video, host)) return;
    const base = Number.isFinite(video.currentTime) && video.currentTime > 0 ? video.currentTime : host._state.positionSec;
    const delta = cmd === PLAYER_COMMAND.SEEK_FORWARD
      ? PLAYER_THRESHOLDS.SEEK_STEP_STAGE_SEC
      : -PLAYER_THRESHOLDS.SEEK_STEP_STAGE_SEC;
    seekPlayerTo(host, base + delta, { command: cmd, markSeeking: true });
    return;
  } else if (cmd === 'frame-back' || cmd === 'frame-forward') {
    if (!isMediaAvailable(video, host)) return;
    const deltaFrames = cmd === 'frame-forward' ? 1 : -1;
    const fps = host._frameRate && host._frameRate > 0 ? host._frameRate : 24;
    const base = Number.isFinite(video.currentTime) && video.currentTime > 0 ? video.currentTime : host._state.positionSec;
    video.pause?.();

    seekPlayerTo(host, base + deltaFrames / fps, { command: PLAYER_COMMAND.FRAME_STEP, detail: { deltaFrames }, pause: true, markSeeking: true });
    return;
  } else if (cmd === PLAYER_COMMAND.JUMP_LIVE) {
    if (!isMediaAvailable(video, host)) return;
    const bounds = resolveSeekBounds(host);
    const fallbackEdge = host._state.liveEdgeSec ?? (Number.isFinite(video.duration) ? video.duration : resolveEffectiveDuration(video, host));
    seekPlayerTo(host, bounds?.end ?? fallbackEdge ?? 0, { command: PLAYER_COMMAND.JUMP_LIVE, markSeeking: true });
    return;
  } else if (cmd === PLAYER_COMMAND.SKIP && host._state.activeSkipSegment && skipActiveSegmentManually(host, video)) {
    return;
  }

  emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: cmd });
};
