import { PLAYBACK_STATUS } from '@openwebclient/data-types/player';
import type { LoadingState, PlayerViewState, VideoPlayerHostLike } from '../constants.ts';
import { LOADING_STATE } from '../playerEnums.ts';
import type { PlayerElements } from './playerElements.ts';
import { closeSettingsMenu, type SettingsMenuElements } from './overlays/settingsMenuState.ts';

/** Updates the player's visible loading/buffering overlay phase without emitting external player actions. */
export const setPlayerLoadingState = (host: VideoPlayerHostLike, next: LoadingState): boolean => {
  if ((host._state.loadingState ?? LOADING_STATE.IDLE) === next) return false;
  host._state = { ...host._state, loadingState: next };
  host.updateStatusAndButtons();
  return true;
};

const LOADING_LABELS: Readonly<Record<LoadingState, string>> = Object.freeze({
  idle: '',
  loading: 'Loading stream…',
  seeking: 'Seeking…',
  buffering: 'Buffering…',
});

/** Synchronizes the loading spinner overlay visibility, label, and stage attribute. */
export const syncLoadingOverlay = (
  els: Pick<PlayerElements, 'loadingOverlay' | 'loadingLabel' | 'stage'>,
  loadingState: LoadingState,
): void => {
  if (els.loadingOverlay) {
    els.loadingOverlay.style.display = loadingState === LOADING_STATE.IDLE ? 'none' : 'flex';
    els.loadingOverlay.setAttribute?.('aria-hidden', loadingState === LOADING_STATE.IDLE ? 'true' : 'false');
    els.loadingOverlay.setAttribute?.('data-state', loadingState);
  }
  if (els.loadingLabel) els.loadingLabel.textContent = LOADING_LABELS[loadingState] ?? '';
  els.stage?.setAttribute?.('data-loading', loadingState);
};

/** Synchronizes the center paused / click-to-play overlay visibility and label. */
export const syncPauseOverlay = (
  els: Pick<PlayerElements, 'pauseOverlay' | 'pauseLabel'> & SettingsMenuElements,
  state: Pick<PlayerViewState, 'status' | 'autoplayBlocked'>,
  loadingState: LoadingState,
  mediaLoaded: boolean,
): void => {
  const showPause = Boolean(mediaLoaded && state.status === PLAYBACK_STATUS.PAUSED && loadingState === LOADING_STATE.IDLE);
  if (showPause) closeSettingsMenu(els);
  if (els.pauseOverlay) {
    els.pauseOverlay.hidden = !showPause;
    els.pauseOverlay.style.display = showPause ? 'flex' : 'none';
    els.pauseOverlay.setAttribute?.('aria-hidden', showPause ? 'false' : 'true');
  }
  if (els.pauseLabel) {
    els.pauseLabel.textContent = state.autoplayBlocked ? 'Click to Play' : 'Paused';
  }
};

/** Synchronizes the accessible stream-unavailable / retry overlay visibility and detail text. */
export const syncErrorOverlay = (
  els: Pick<PlayerElements, 'errorOverlay' | 'errorDetail' | 'btnRetryStream'>,
  errorMessage: string,
): void => {
  const showError = Boolean(errorMessage);
  if (els.errorOverlay) {
    els.errorOverlay.hidden = !showError;
    els.errorOverlay.style.display = showError ? 'flex' : 'none';
    els.errorOverlay.setAttribute?.('aria-hidden', showError ? 'false' : 'true');
  }
  if (els.errorDetail) els.errorDetail.textContent = errorMessage;
  if (els.btnRetryStream) els.btnRetryStream.disabled = !showError;
};
