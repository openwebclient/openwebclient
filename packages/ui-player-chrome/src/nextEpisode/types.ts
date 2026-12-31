import type { NextEpisodeTriggerSource } from '../playerChromeEnums.ts';

/** Metadata describing the queued next episode rendered and emitted by the next-episode card. */
export interface NextEpisodeItem {
  readonly id?: string;
  readonly title: string;
  readonly seriesTitle?: string;
  readonly seasonNumber?: number;
  readonly episodeNumber?: number;
  readonly episodeLabel?: string;
  readonly thumbnailUrl?: string;
  readonly durationSec?: number;
  readonly startAtRemainingSec?: number;
}

/** Immutable snapshot of the next-episode card visibility, countdown, and emission state. */
export interface NextEpisodeState {
  readonly visible: boolean;
  readonly cancelled: boolean;
  readonly countdownSec: number;
  readonly emittedPlayNext: boolean;
  readonly autoplayNext: boolean;
  readonly item: NextEpisodeItem | null;
}

/** Playback telemetry passed into `NextEpisodeController.updatePlayback`. */
export interface NextEpisodePlaybackSnapshot {
  readonly remainingSec?: number;
  readonly positionSec?: number;
  readonly durationSec?: number;
  readonly isLive?: boolean;
  readonly inAdBreak?: boolean;
  readonly ended?: boolean;
}

/** Explicit trigger origin bypassing remaining-time polling (outro skip or media end). */
export type { NextEpisodeTriggerSource };

/** Injectable interval timer adapter returning an idempotent stop callback. */
export interface NextEpisodeTimerAdapter {
  startInterval(callback: () => void, intervalMs: number): () => void;
}

/** Configuration and lifecycle callbacks for `createNextEpisodeController`. */
export interface NextEpisodeControllerOptions {
  readonly initialItem?: NextEpisodeItem | null;
  readonly thresholdSec?: number;
  readonly tickIntervalMs?: number;
  readonly timers?: NextEpisodeTimerAdapter;
  readonly eventTarget?: EventTarget | null;
  readonly onPlayNext?: (item: NextEpisodeItem) => void;
  readonly onReplay?: () => void;
  readonly onCancel?: (item: NextEpisodeItem | null) => void;
  readonly onStateChange?: (state: NextEpisodeState) => void;
  readonly getAutoplayNext?: () => boolean;
  readonly subscribeAutoplayNext?: (listener: (enabled: boolean) => void) => () => void;
  readonly setAutoplayNext?: (enabled: boolean) => boolean;
}

/** Stateful controller managing next-episode countdown, autoplay persistence, and action guards. */
export interface NextEpisodeController {
  getState(): NextEpisodeState;
  updatePlayback(snapshot: NextEpisodePlaybackSnapshot): NextEpisodeState;
  trigger(source?: NextEpisodeTriggerSource): NextEpisodeState;
  tick(): NextEpisodeState;
  playNext(): boolean;
  cancel(): void;
  replay(): void;
  setAutoplayNext(enabled: boolean): boolean;
  resetForItem(item: NextEpisodeItem | null): NextEpisodeState;
  destroy(): void;
}

/** User action callbacks wired by `bindNextEpisodeView`. */
export interface NextEpisodeViewActions {
  readonly onPlayNext: () => void;
  readonly onCancel: () => void;
  readonly onReplay: () => void;
}
