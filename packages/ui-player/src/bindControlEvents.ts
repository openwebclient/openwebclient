import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { writeStoredAutoplayNext, type VideoPlayerHostLike } from './constants.ts';
import { togglePlayerFullscreen } from './playerHudController.ts';
import { bindPlayerKeyboardAndHud } from './playerKeyboardController.ts';
import { clampSeekTarget, isMediaAvailable as hasAvailableMedia, resolveSeekBounds, seekPlayerTo } from './playerSeek.ts';
import { formatTimecode, type PlayerElements } from './template.ts';

export type { VideoPlayerHostLike } from './constants.ts';

const SCRUB_COMMIT_DELAY_MS = 140;

function resolveEffectiveDuration(video: HTMLVideoElement, host: VideoPlayerHostLike): number {
  if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;
  if (host._resolvedMediaDurationSec && host._resolvedMediaDurationSec > 0) return host._resolvedMediaDurationSec;
  return host._state.durationSec > 0 ? host._state.durationSec : 0;
}

export function bindControlEvents({
  host,
  els,
}: {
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

  const updateScrubPreview = (targetSec: number): void => {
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

  const commitScrub = (): void => {
    clearScrubTimer();
    if (pendingScrubSec === null) return;
    const targetSec = pendingScrubSec;
    pendingScrubSec = null;
    if (host._state.status === 'ad-break' || !hasAvailableMedia(video, host)) return;
    seekPlayerTo(host, targetSec, { command: 'seek', markSeeking: true });
  };

  els.stage.querySelectorAll('button[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.getAttribute('data-cmd');
      if (cmd === 'toggle-autoplay') {
        const nextAuto = !Boolean(host._autoplayNext ?? host._state.autoplayNext);
        host._autoplayNext = nextAuto;
        writeStoredAutoplayNext(nextAuto);

        host._state = { ...host._state, autoplayNext: nextAuto };
        host.updateStatusAndButtons();
        emitComponentEvent(host, 'sbc-autoplay-change', { autoplayNext: nextAuto });
        return;
      }

      if (cmd === 'toggle-play' && (video.src || host._driver)) {
        if (video.paused) void video.play?.().catch(() => {});
        else video.pause?.();
      } else if (cmd === 'seek-back' || cmd === 'seek-forward') {
        if (!hasAvailableMedia(video, host)) return;
        const base = Number.isFinite(video.currentTime) && video.currentTime > 0
          ? video.currentTime
          : host._state.positionSec;
        const delta = cmd === 'seek-forward' ? 10 : -10;
        seekPlayerTo(host, base + delta, { command: cmd, markSeeking: true });
        return;
      } else if (cmd === 'frame-back' || cmd === 'frame-forward') {
        if (!hasAvailableMedia(video, host)) return;
        const deltaFrames = cmd === 'frame-forward' ? 1 : -1;
        const fps = host._frameRate && host._frameRate > 0 ? host._frameRate : 24;
        const base = Number.isFinite(video.currentTime) && video.currentTime > 0
          ? video.currentTime
          : host._state.positionSec;

        video.pause?.();
        seekPlayerTo(host, base + deltaFrames / fps, {
          command: 'frame-step',
          detail: { deltaFrames },
          pause: true,
          markSeeking: true,
        });
        return;
      } else if (cmd === 'jump-live') {
        if (!hasAvailableMedia(video, host)) return;
        const bounds = resolveSeekBounds(host);
        const fallbackEdge = host._state.liveEdgeSec ??
          (Number.isFinite(video.duration) ? video.duration : resolveEffectiveDuration(video, host));
        seekPlayerTo(host, bounds?.end ?? fallbackEdge ?? 0, { command: 'jump-live', markSeeking: true });
        return;
      } else if (cmd === 'skip' && host._state.activeSkipSegment) {
        seekPlayerTo(host, host._state.activeSkipSegment.endSec, { command: 'skip', markSeeking: true });
        return;
      }
      emitComponentEvent(host, 'sbc-player-action', { command: cmd });
    });
  });

  video.addEventListener('click', () => { els.btnPlay.click(); });
  video.addEventListener('dblclick', () => { togglePlayerFullscreen(els); });

  els.scrubber.addEventListener('input', () => {
    if (host._state.status === 'ad-break' || !hasAvailableMedia(video, host)) return;
    const targetSec = clampSeekTarget(host, Number(els.scrubber.value) || 0);
    els.scrubber.value = String(targetSec);
    pendingScrubSec = targetSec;

    const currentLoading = host._state.loadingState ?? 'idle';
    host._state = {
      ...host._state,
      positionSec: targetSec,
      loadingState: currentLoading === 'loading' ? 'loading' : 'seeking',
    };
    host.updateTimeline();
    host.updateStatusAndButtons();
    host.updateCaption();
    updateScrubPreview(targetSec);

    clearScrubTimer();
    scrubCommitTimer = setTimeout(commitScrub, SCRUB_COMMIT_DELAY_MS);
  });

  els.scrubber.addEventListener('change', () => {
    if (host._state.status === 'ad-break' || !hasAvailableMedia(video, host)) {
      pendingScrubSec = null;
      clearScrubTimer();
      els.scrubPreview.style.display = 'none';
      return;
    }
    if (pendingScrubSec === null) {
      pendingScrubSec = clampSeekTarget(host, Number(els.scrubber.value) || 0);
    }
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
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-rate', rate });
  });

  els.selAudio.addEventListener('change', () => {
    const lang = els.selAudio.value;
    host._driver?.selectAudioTrack(lang);
    host._state = { ...host._state, audioTrack: lang };
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-audio', audioTrack: lang });
  });

  els.selSub.addEventListener('change', () => {
    const lang = els.selSub.value;
    host._driver?.selectTextTrack(lang);
    host._state = { ...host._state, subtitleTrack: lang };
    host.updateCaption();
    emitComponentEvent(host, 'sbc-player-action', { command: 'set-subtitle', subtitleTrack: lang });
  });

  els.btnPip.addEventListener('click', () => { void host._driver?.requestPictureInPicture().catch(() => {}); });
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
  return () => {
    clearScrubTimer();
    pendingScrubSec = null;
    unbindKeyboard();
  };
}
