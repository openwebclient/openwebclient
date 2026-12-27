import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { updatePlayerPreferences } from '../sync/playerPreferences.ts';
import type { PlayerElements } from '../template.ts';
import { executePlayerButtonCommand, updatePlayerScrubPreview } from './controlCommands.ts';
import { bindPlayerKeyboardAndHud } from './playerKeyboardController.ts';
import { togglePlayerFullscreen } from './playerHudController.ts';
import { clampSeekTarget, isMediaAvailable, seekPlayerTo } from './playerSeek.ts';
import { bindPlayerSkipPreferences } from './skipSegmentController.ts';

export type { VideoPlayerHostLike } from '../constants.ts';
const SCRUB_COMMIT_DELAY_MS = 140;

export function bindControlEvents({ host, els }: {
  host: VideoPlayerHostLike;
  els: PlayerElements;
}): () => void {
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
    if (host._state.status === 'ad-break' || !isMediaAvailable(video, host)) return;
    seekPlayerTo(host, targetSec, { command: 'seek', markSeeking: true });
  };

  els.stage.querySelectorAll('button[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.getAttribute?.('aria-disabled') === 'true') return;
      executePlayerButtonCommand(host, els, btn.getAttribute('data-cmd'));
    });
  });

  video.addEventListener('click', () => { els.btnPlay.click(); });
  video.addEventListener('dblclick', () => { togglePlayerFullscreen(els); });

  els.scrubber.addEventListener('input', () => {
    if (host._state.status === 'ad-break' || !isMediaAvailable(video, host)) return;
    const targetSec = clampSeekTarget(host, Number(els.scrubber.value) || 0);
    els.scrubber.value = String(targetSec);
    pendingScrubSec = targetSec;

    const currentLoading = host._state.loadingState ?? 'idle';
    host._state = { ...host._state, positionSec: targetSec, loadingState: currentLoading === 'loading' ? 'loading' : 'seeking' };
    host.updateTimeline();
    host.updateStatusAndButtons();
    host.updateCaption();
    updatePlayerScrubPreview(host, els, targetSec);

    clearScrubTimer();
    scrubCommitTimer = setTimeout(commitScrub, SCRUB_COMMIT_DELAY_MS);
  });

  els.scrubber.addEventListener('change', () => {
    if (host._state.status === 'ad-break' || !isMediaAvailable(video, host)) {
      pendingScrubSec = null;
      clearScrubTimer();
      els.scrubPreview.style.display = 'none';
      return;
    }
    if (pendingScrubSec === null) pendingScrubSec = clampSeekTarget(host, Number(els.scrubber.value) || 0);
    commitScrub();
    els.scrubPreview.style.display = 'none';
  });

  els.btnMute.addEventListener('click', () => {
    video.muted = !video.muted;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
    els.btnMute.setAttribute?.('data-muted', video.muted ? 'true' : 'false');
  });

  els.volSlider.addEventListener('input', () => {
    const vol = Number(els.volSlider.value);
    video.volume = vol;
    video.muted = vol === 0;
    els.btnMute.textContent = video.muted ? 'Unmute' : 'Mute';
    els.btnMute.setAttribute?.('data-muted', video.muted ? 'true' : 'false');
  });

  els.selRate.addEventListener('change', () => {
    const rate = Number(els.selRate.value) || 1;
    video.playbackRate = rate;
    host._driver?.setRate(rate);
    host._state = { ...host._state, playbackRate: rate };
    updatePlayerPreferences({ playbackSpeed: rate });
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-rate', rate });
  });

  els.selAudio.addEventListener('change', () => {
    const lang = els.selAudio.value;
    host._driver?.selectAudioTrack(lang);
    host._state = { ...host._state, audioTrack: lang };
    updatePlayerPreferences({ preferredAudioTrack: lang });
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-audio', audioTrack: lang });
  });

  els.selSub.addEventListener('change', () => {
    const lang = els.selSub.value;
    host._driver?.selectTextTrack(lang);
    host._state = { ...host._state, subtitleTrack: lang };
    updatePlayerPreferences({ subtitleLanguage: lang });
    host.updateCaption();
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-subtitle', subtitleTrack: lang });
  });

  els.btnPip.addEventListener('click', () => { void host._driver?.requestPictureInPicture().catch(() => false); });
  els.btnFs.addEventListener('click', () => { togglePlayerFullscreen(els); });

  els.btnToggleUrl?.addEventListener('click', () => {
    const nextOpen = els.stage.getAttribute?.('data-url-open') !== 'true';
    els.stage.setAttribute?.('data-url-open', nextOpen ? 'true' : 'false');
    if (nextOpen) els.networkUrlInput?.focus?.();
  });

  els.btnToggleQos?.addEventListener('click', () => {
    host._showQos = !host._showQos;
    els.stage.setAttribute?.('data-qos-open', host._showQos ? 'true' : 'false');
    host.updateQos();
  });

  els.networkUrlForm?.addEventListener('submit', (e: Event) => {
    e.preventDefault();
    const url = els.networkUrlInput?.value?.trim() ?? '';
    if (!url) return;
    els.stage.setAttribute?.('data-url-open', 'false');
    emitComponentEvent(host, 'sbc-player-open-url', { url });
    void host.loadMedia?.({ streamUrl: url, autoplay: true, streamGatewayUrl: host._streamGatewayUrl ?? null });
  });

  const unbindKeyboard = bindPlayerKeyboardAndHud(host, els);
  const unbindSkipPrefs = bindPlayerSkipPreferences(host);
  return () => {
    clearScrubTimer();
    pendingScrubSec = null;
    unbindKeyboard();
    unbindSkipPrefs();
  };
}
