import type { VideoPlayerHostLike } from '../constants.ts';

/** Minimal audio control elements consumed by `syncPlayerAudioUi` and `unmutePlayerAudio`. */
export interface PlayerAudioControlEls {
  readonly btnMute: Pick<HTMLButtonElement, 'textContent' | 'setAttribute'>;
  readonly volSlider: Pick<HTMLInputElement, 'value'> | null;
  readonly btnUnmuteOverlay: { hidden: boolean; readonly style: { display: string } } | null;
}

/** Synchronizes `#btn-mute`, `#vol-slider`, and the autoplay-muted unmute pill with `<video>`. */
export const syncPlayerAudioUi = (
  host: Pick<VideoPlayerHostLike, '_autoplayMuted'>,
  video: Pick<HTMLVideoElement, 'muted' | 'volume'>,
  els: PlayerAudioControlEls,
): void => {
  const muted = Boolean(video.muted);
  els.btnMute.textContent = muted ? 'Unmute' : 'Mute';
  els.btnMute.setAttribute?.('data-muted', muted ? 'true' : 'false');
  els.btnMute.setAttribute?.('aria-label', muted ? 'Unmute (M)' : 'Mute (M)');

  if (els.volSlider) {
    const vol = muted ? 0 : (Number.isFinite(video.volume) ? video.volume : 1);
    els.volSlider.value = String(vol);
  }

  const showOverlay = Boolean(host._autoplayMuted && muted);
  if (els.btnUnmuteOverlay) {
    els.btnUnmuteOverlay.hidden = !showOverlay;
    els.btnUnmuteOverlay.style.display = showOverlay ? 'inline-flex' : 'none';
  }
};

/** Unmutes `<video>`, clears any autoplay-forced mute flag, and refreshes the player audio UI. */
export const unmutePlayerAudio = (
  host: Pick<VideoPlayerHostLike, '_autoplayMuted'>,
  video: Pick<HTMLVideoElement, 'muted' | 'volume'>,
  els: PlayerAudioControlEls,
): void => {
  video.muted = false;
  if (!Number.isFinite(video.volume) || video.volume === 0) video.volume = 1;
  host._autoplayMuted = false;
  syncPlayerAudioUi(host, video, els);
};
