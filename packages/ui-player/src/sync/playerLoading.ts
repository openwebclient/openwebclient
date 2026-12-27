import type { LoadingState, VideoPlayerHostLike } from '../constants.ts';

/** Updates the player's visible loading/buffering overlay phase without emitting external player actions. */
export function setPlayerLoadingState(host: VideoPlayerHostLike, next: LoadingState): boolean {
  if ((host._state.loadingState ?? 'idle') === next) return false;
  host._state = { ...host._state, loadingState: next };
  host.updateStatusAndButtons();
  return true;
}
