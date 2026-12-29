/** Next-episode countdown controller and accessible DOM card helpers. */
export { createNextEpisodeController } from './nextEpisodeController.ts';
export {
  bindNextEpisodeView,
  focusNextEpisodePrimaryAction,
  formatEpisodeBadge,
  formatNextEpisodeCountdown,
  renderNextEpisodeCardMarkup,
  updateNextEpisodeView,
} from './nextEpisodeView.ts';
export type {
  NextEpisodeController,
  NextEpisodeControllerOptions,
  NextEpisodeItem,
  NextEpisodePlaybackSnapshot,
  NextEpisodeState,
  NextEpisodeTimerAdapter,
  NextEpisodeTriggerSource,
  NextEpisodeViewActions,
} from './types.ts';
