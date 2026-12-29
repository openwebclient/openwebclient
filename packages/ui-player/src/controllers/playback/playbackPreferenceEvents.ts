import type { VideoPlayerHostLike } from '../../constants.ts';
import type { PlayerElements } from '../../template.ts';
import {
  bindPlayerPlaybackPreferences,
  setPlayerPlaybackSpeed,
  setPlayerQualityCeiling,
} from './playbackPreferencesController.ts';

/** Binds speed/quality HUD selectors and shared preference synchronization with full cleanup. */
export const bindPlayerPlaybackControls = (host: VideoPlayerHostLike, els: PlayerElements): () => void => {
  const onRateChange = (): void => {
    setPlayerPlaybackSpeed(host, els.selRate.value);
  };
  const onQualityChange = (): void => {
    if (els.selQuality.disabled || els.selQuality.getAttribute('aria-disabled') === 'true') return;
    setPlayerQualityCeiling(host, els.selQuality.value);
  };

  els.selRate.addEventListener('change', onRateChange);
  els.selQuality.addEventListener('change', onQualityChange);
  const unbindPreferences = bindPlayerPlaybackPreferences(host);

  return () => {
    els.selRate.removeEventListener('change', onRateChange);
    els.selQuality.removeEventListener('change', onQualityChange);
    unbindPreferences();
  };
};
