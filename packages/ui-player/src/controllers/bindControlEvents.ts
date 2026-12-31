import { PLAYBACK_STATUS, PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { LOADING_STATE, type VideoPlayerHostLike } from '../constants.ts';
import { syncPlayerAudioUi, unmutePlayerAudio } from '../sync/playerAudioSync.ts';
import { updatePlayerPreferences } from '../sync/playerPreferences.ts';
import { PLAYER_DATA_ATTR, PLAYER_DOM_EVENT } from '../playerProtocol.ts';
import type { PlayerElements } from '../template.ts';
import { executePlayerButtonCommand, updatePlayerScrubPreview } from './controlCommands.ts';
import { bindPlayerKeyboardAndHud } from './playerKeyboardController.ts';
import { bindPlayerPlaybackControls } from './playback/playbackPreferenceEvents.ts';
import { bindPlayerOverlayActions, togglePlayerFullscreen } from './playerHudController.ts';
import { clampSeekTarget, isMediaAvailable, seekPlayerTo } from './playerSeek.ts';
import { bindPlayerSkipPreferences } from './skipSegmentController.ts';

export type { VideoPlayerHostLike } from '../constants.ts';
const SCRUB_COMMIT_DELAY_MS = 140;

export const bindControlEvents = ({ host, els }: {
  host: VideoPlayerHostLike;
  els: PlayerElements;
}): () => void => {
  const { video } = els;
  let pendingScrubSec: number | null = null;
  let scrubCommitTimer: ReturnType<typeof setTimeout> | null = null;

  const clearScrubTimer = (): void => {
    if (scrubCommitTimer !== null) {
      clearTimeout(scrubCommitTimer);
      scrubCommitTimer = null;
    }
  };

  const commitScrub = (): void => {
    clearScrubTimer();
    if (pendingScrubSec === null) return;
    const targetSec = pendingScrubSec;
    pendingScrubSec = null;
    if (host._state.status === PLAYBACK_STATUS.AD_BREAK || !isMediaAvailable(video, host)) return;
    seekPlayerTo(host, targetSec, { command: PLAYER_COMMAND.SEEK, markSeeking: true });
  };

  els.stage.querySelectorAll(`button[${PLAYER_DATA_ATTR.CMD}]`).forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.getAttribute?.('aria-disabled') === 'true') return;
      executePlayerButtonCommand(host, els, btn.getAttribute(PLAYER_DATA_ATTR.CMD));
    });
  });

  video.addEventListener('click', () => { els.btnPlay.click(); });
  video.addEventListener('dblclick', () => { togglePlayerFullscreen(els); });

  els.scrubber.addEventListener('input', () => {
    if (host._state.status === PLAYBACK_STATUS.AD_BREAK || !isMediaAvailable(video, host)) return;
    const targetSec = clampSeekTarget(host, Number(els.scrubber.value) || 0);
    els.scrubber.value = String(targetSec);
    pendingScrubSec = targetSec;

    const currentLoading = host._state.loadingState ?? LOADING_STATE.IDLE;
    host._state = {
      ...host._state,
      positionSec: targetSec,
      loadingState: currentLoading === LOADING_STATE.LOADING ? LOADING_STATE.LOADING : LOADING_STATE.SEEKING,
    };
    host.updateTimeline();
    host.updateStatusAndButtons();
    host.updateCaption();
    updatePlayerScrubPreview(host, els, targetSec);

    clearScrubTimer();
    scrubCommitTimer = setTimeout(commitScrub, SCRUB_COMMIT_DELAY_MS);
  });

  els.scrubber.addEventListener('change', () => {
    if (host._state.status === PLAYBACK_STATUS.AD_BREAK || !isMediaAvailable(video, host)) {
      pendingScrubSec = null;
      clearScrubTimer();
      els.scrubPreview.style.display = 'none';
      return;
    }
    if (pendingScrubSec === null) pendingScrubSec = clampSeekTarget(host, Number(els.scrubber.value) || 0);
    commitScrub();
    els.scrubPreview.style.display = 'none';
  });

  els.btnUnmuteOverlay?.addEventListener('click', () => {
    unmutePlayerAudio(host, video, els);
  });

  els.btnMute.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted) host._autoplayMuted = false;
    syncPlayerAudioUi(host, video, els);
  });

  els.volSlider.addEventListener('input', () => {
    const vol = Number(els.volSlider.value);
    video.volume = vol;
    video.muted = vol === 0;
    if (!video.muted) host._autoplayMuted = false;
    syncPlayerAudioUi(host, video, els);
  });

  els.selAudio.addEventListener('change', () => {
    const lang = els.selAudio.value;
    host._driver?.selectAudioTrack(lang);
    host._state = { ...host._state, audioTrack: lang };
    updatePlayerPreferences({ preferredAudioTrack: lang });
    emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: PLAYER_COMMAND.SET_AUDIO, audioTrack: lang });
  });

  els.selSub.addEventListener('change', () => {
    const lang = els.selSub.value;
    host._driver?.selectTextTrack(lang);
    host._state = { ...host._state, subtitleTrack: lang };
    updatePlayerPreferences({ subtitleLanguage: lang });
    host.updateCaption();
    emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: PLAYER_COMMAND.SET_SUBTITLE, subtitleTrack: lang });
  });

  els.btnPip.addEventListener('click', () => { void host._driver?.requestPictureInPicture().catch(() => false); });
  els.btnFs.addEventListener('click', () => { togglePlayerFullscreen(els); });
  bindPlayerOverlayActions(host, els);

  const unbindKeyboard = bindPlayerKeyboardAndHud(host, els);
  const unbindSkipPrefs = bindPlayerSkipPreferences(host);
  const unbindPlaybackPrefs = bindPlayerPlaybackControls(host, els);
  return () => {
    clearScrubTimer();
    pendingScrubSec = null;
    unbindKeyboard();
    unbindSkipPrefs();
    unbindPlaybackPrefs();
  };
};
