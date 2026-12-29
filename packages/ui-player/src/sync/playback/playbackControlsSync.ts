import type { PlayerDriverLike, PlayerViewState } from '../../constants.ts';
import type { PlayerElements } from '../../template.ts';
import { getPlayerPreferences, type PlayerPreferences, type PlayerQualityCeiling } from '../playerPreferences.ts';
import {
  formatPlaybackSpeed,
  normalizePlaybackSpeed,
  PLAYBACK_SPEED_OPTIONS,
  resolveQualityAvailability,
} from './playbackControls.ts';

/** Human-readable label for a persisted quality ceiling option. */
export const formatQualityCeiling = (ceiling: PlayerQualityCeiling): string => {
  return ceiling === 'auto' ? 'Auto' : ceiling;
};

const speedOptionMarkup = (rates: ReadonlyArray<number>): string => {
  return rates
    .map((rate) => `<option value="${rate}"${rate === 1 ? ' selected' : ''}>${formatPlaybackSpeed(rate)}</option>`)
    .join('');
};

const qualityOptionMarkup = (options: ReadonlyArray<PlayerQualityCeiling>): string => {
  return options.map((ceiling) => `<option value="${ceiling}">${formatQualityCeiling(ceiling)}</option>`).join('');
};

const syncSpeedSelector = (els: PlayerElements, state: PlayerViewState, prefs: PlayerPreferences): void => {
  const storedSpeed = normalizePlaybackSpeed(prefs.playbackSpeed, 1);
  const speed = normalizePlaybackSpeed(state.playbackRate, storedSpeed);
  const rates = PLAYBACK_SPEED_OPTIONS.includes(speed)
    ? PLAYBACK_SPEED_OPTIONS
    : [...PLAYBACK_SPEED_OPTIONS, speed].sort((a, b) => a - b);

  const rateSig = rates.join('|');
  if (els.selRate.getAttribute('data-sig') !== rateSig) {
    els.selRate.setAttribute('data-sig', rateSig);
    els.selRate.innerHTML = speedOptionMarkup(rates);
  }

  els.selRate.value = String(speed);
  els.selRate.disabled = false;
  els.selRate.setAttribute('aria-disabled', 'false');
  els.selRate.title = `Playback speed (${formatPlaybackSpeed(speed)})`;
  els.selRate.setAttribute('title', els.selRate.title);
};

const syncQualitySelector = (els: PlayerElements, prefs: PlayerPreferences, driver: PlayerDriverLike | null): void => {
  const quality = resolveQualityAvailability(driver);
  const storedCeiling = prefs.qualityCeiling;
  const options: PlayerQualityCeiling[] = ['auto', ...quality.caps];
  if (storedCeiling !== 'auto' && !options.includes(storedCeiling)) options.push(storedCeiling);

  const qualitySig = `${quality.available ? '1' : '0'}|${options.join('|')}`;
  if (els.selQuality.getAttribute('data-sig') !== qualitySig) {
    els.selQuality.setAttribute('data-sig', qualitySig);
    els.selQuality.innerHTML = qualityOptionMarkup(options);
  }

  els.selQuality.value = storedCeiling;
  els.selQuality.disabled = !quality.available;

  els.selQuality.setAttribute('aria-disabled', quality.available ? 'false' : 'true');
  els.selQuality.setAttribute('data-quality-available', quality.available ? 'true' : 'false');
  els.selQuality.setAttribute('data-disabled-reason', quality.available ? '' : quality.reason);

  els.selQuality.title = quality.available
    ? `Video quality (${formatQualityCeiling(storedCeiling)})`
    : quality.reason;
  els.selQuality.setAttribute('title', els.selQuality.title);
  els.selQuality.setAttribute(
    'aria-label',
    quality.available ? 'Video quality' : `Video quality: ${quality.reason}`,
  );
};

/** Synchronizes persisted playback speed and adaptive quality selectors, fallback states, and live status. */
export const syncPlaybackControls = (
  els: PlayerElements,
  state: PlayerViewState,
  driver: PlayerDriverLike | null,
  prefs: PlayerPreferences = getPlayerPreferences(),
  statusText = '',
): void => {
  syncSpeedSelector(els, state, prefs);
  syncQualitySelector(els, prefs, driver);

  if (els.playbackStatus) els.playbackStatus.textContent = statusText;
};
