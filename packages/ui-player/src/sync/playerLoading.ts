import type { LoadingState, PlayerViewState, VideoPlayerHostLike } from '../constants.ts';
import type { PlayerElements } from './playerElements.ts';

/** Updates the player's visible loading/buffering overlay phase without emitting external player actions. */
export const setPlayerLoadingState = (host: VideoPlayerHostLike, next: LoadingState): boolean => {
  if ((host._state.loadingState ?? 'idle') === next) return false;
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
    els.loadingOverlay.style.display = loadingState === 'idle' ? 'none' : 'flex';
    els.loadingOverlay.setAttribute?.('aria-hidden', loadingState === 'idle' ? 'true' : 'false');
    els.loadingOverlay.setAttribute?.('data-state', loadingState);
  }
  if (els.loadingLabel) els.loadingLabel.textContent = LOADING_LABELS[loadingState] ?? '';
  els.stage?.setAttribute?.('data-loading', loadingState);
};

/** Synchronizes the center paused / click-to-play overlay visibility and label. */
export const syncPauseOverlay = (
  els: Pick<PlayerElements, 'pauseOverlay' | 'pauseLabel'>,
  state: Pick<PlayerViewState, 'status' | 'autoplayBlocked'>,
  loadingState: LoadingState,
  mediaLoaded: boolean,
): void => {
  const showPause = Boolean(mediaLoaded && state.status === 'paused' && loadingState === 'idle');
  if (els.pauseOverlay) {
    els.pauseOverlay.hidden = !showPause;
    els.pauseOverlay.style.display = showPause ? 'flex' : 'none';
    els.pauseOverlay.setAttribute?.('aria-hidden', showPause ? 'false' : 'true');
  }
  if (els.pauseLabel) {
    els.pauseLabel.textContent = state.autoplayBlocked ? 'Click to Play' : 'Paused';
  }
};
