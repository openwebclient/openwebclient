import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { writeStoredAutoplayNext, type VideoPlayerHostLike } from './constants.ts';
import { togglePlayerFullscreen } from './playerHudController.ts';
import { bindPlayerKeyboardAndHud } from './playerKeyboardController.ts';
import { formatTimecode, type PlayerElements } from './template.ts';

export type { VideoPlayerHostLike } from './constants.ts';

function resolveEffectiveDuration(video: HTMLVideoElement, host: VideoPlayerHostLike): number {
  if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;
  if (host._resolvedMediaDurationSec && host._resolvedMediaDurationSec > 0) return host._resolvedMediaDurationSec;
  return host._state.durationSec > 0 ? host._state.durationSec : 0;
}

function isMediaAvailable(video: HTMLVideoElement, host: VideoPlayerHostLike): boolean {
  return Boolean(
    host._hasMediaSource ||
      host._driver ||
      video.currentSrc ||
      video.src ||
      host._state.isLive ||
      host._state.durationSec > 0 ||
      host._state.status === 'playing' ||
      host._state.status === 'paused',
  );
}

export function bindControlEvents({
  host,
  els,
}: {
  host: VideoPlayerHostLike;
  els: PlayerElements;
}): () => void {
  const { video } = els;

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

      const maxDur = resolveEffectiveDuration(video, host);
      if (cmd === 'toggle-play' && (video.src || host._driver)) {
        if (video.paused) void video.play?.().catch(() => {});
        else video.pause?.();
      } else if (cmd === 'seek-back') {
        if (!isMediaAvailable(video, host)) return;
        const nextPos = Math.max(0, (video.currentTime || host._state.positionSec) - 10);
        video.currentTime = nextPos;
        host._state = { ...host._state, positionSec: nextPos };
        host.updateTimeline();
      } else if (cmd === 'seek-forward') {
        if (!isMediaAvailable(video, host)) return;
        const rawNext = (video.currentTime || host._state.positionSec) + 10;
        const nextPos = maxDur > 0 ? Math.min(maxDur, rawNext) : rawNext;
        video.currentTime = nextPos;
        host._state = { ...host._state, positionSec: nextPos };
        host.updateTimeline();
      } else if (cmd === 'frame-back' || cmd === 'frame-forward') {
        if (!isMediaAvailable(video, host)) return;
        const deltaFrames = cmd === 'frame-forward' ? 1 : -1;
        const fps = host._frameRate && host._frameRate > 0 ? host._frameRate : 24;

        video.pause?.();
        const rawNext = (video.currentTime || host._state.positionSec) + deltaFrames / fps;
        const nextPos = Math.max(0, maxDur > 0 ? Math.min(maxDur, rawNext) : rawNext);

        video.currentTime = nextPos;
        host._state = { ...host._state, positionSec: nextPos, status: 'paused' };
        host.updateTimeline();
        host.updateStatusAndButtons();
        emitComponentEvent(host, 'sbc-player-action', { command: 'frame-step', deltaFrames, positionSec: nextPos });
        return;
      } else if (cmd === 'jump-live') {
        const liveEdge = host._state.liveEdgeSec ?? (Number.isFinite(video.duration) ? video.duration : host._state.durationSec);
        video.currentTime = Math.max(0, liveEdge || 0);
        host._state = { ...host._state, positionSec: video.currentTime };
        host.updateStatusAndButtons();
        host.updateTimeline();
      } else if (cmd === 'skip' && host._state.activeSkipSegment) {
        const endSec = host._state.activeSkipSegment.endSec;
        video.currentTime = endSec;
        host._state = { ...host._state, positionSec: endSec, activeSkipSegment: null };
        host.updateStatusAndButtons();
        host.updateTimeline();
      }
      emitComponentEvent(host, 'sbc-player-action', { command: cmd });
    });
  });

  video.addEventListener('click', () => { els.btnPlay.click(); });
  video.addEventListener('dblclick', () => { togglePlayerFullscreen(els); });

  els.scrubber.addEventListener('input', () => {
    if (host._state.status === 'ad-break' || !isMediaAvailable(video, host)) return;
    const maxDur = resolveEffectiveDuration(video, host);
    const rawSec = Number(els.scrubber.value) || 0;

    const targetSec = Math.max(0, maxDur > 0 ? Math.min(maxDur, rawSec) : rawSec);
    video.currentTime = targetSec;
    host._state = { ...host._state, positionSec: targetSec };
    host.updateTimeline();
    host.updateCaption();

    const frame = host._bif?.getFrameAt(targetSec);
    if (frame) {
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
    }
    emitComponentEvent(host, 'sbc-player-action', { command: 'seek', positionSec: targetSec });
  });

  els.scrubber.addEventListener('change', () => { els.scrubPreview.style.display = 'none'; });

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

  return bindPlayerKeyboardAndHud(host, els);
}
