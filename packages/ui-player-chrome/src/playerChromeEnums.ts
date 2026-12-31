import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Closed-world close reasons emitted by `<sbc-episode-drawer>`. */
export const EPISODE_DRAWER_CLOSE_REASON = /*#__PURE__*/ Object.freeze({
  ESCAPE: 'escape',
  BACKDROP: 'backdrop',
  BUTTON: 'button',
} as const);

/** Close reason for `EpisodeDrawerCloseDetail`. */
export type EpisodeDrawerCloseReason =
  (typeof EPISODE_DRAWER_CLOSE_REASON)[keyof typeof EPISODE_DRAWER_CLOSE_REASON];
/** Ordered canonical drawer close reasons. */
export const EPISODE_DRAWER_CLOSE_REASONS: readonly EpisodeDrawerCloseReason[] =
  freezeEnumValues(EPISODE_DRAWER_CLOSE_REASON);
/** Runtime type guard for `EpisodeDrawerCloseReason`. */
export const isEpisodeDrawerCloseReason = createEnumGuard(EPISODE_DRAWER_CLOSE_REASONS);

/** Closed-world trigger origins for `NextEpisodeController.trigger`. */
export const NEXT_EPISODE_TRIGGER_SOURCE = /*#__PURE__*/ Object.freeze({
  OUTRO_SKIP: 'outro-skip',
  ENDED: 'ended',
} as const);

/** Explicit trigger origin bypassing remaining-time polling (outro skip or media end). */
export type NextEpisodeTriggerSource =
  (typeof NEXT_EPISODE_TRIGGER_SOURCE)[keyof typeof NEXT_EPISODE_TRIGGER_SOURCE];
/** Ordered canonical next-episode trigger sources. */
export const NEXT_EPISODE_TRIGGER_SOURCES: readonly NextEpisodeTriggerSource[] =
  freezeEnumValues(NEXT_EPISODE_TRIGGER_SOURCE);
/** Runtime type guard for `NextEpisodeTriggerSource`. */
export const isNextEpisodeTriggerSource = createEnumGuard(NEXT_EPISODE_TRIGGER_SOURCES);

/** Closed-world broadcast phases for `SbcLiveCountdown`. */
export const LIVE_EVENT_PHASE = /*#__PURE__*/ Object.freeze({
  UPCOMING: 'upcoming',
  LIVE: 'live',
  ENDED: 'ended',
} as const);

/** Lifecycle phase of a scheduled live broadcast. */
export type LiveEventPhase = (typeof LIVE_EVENT_PHASE)[keyof typeof LIVE_EVENT_PHASE];
/** Ordered canonical live event phases. */
export const LIVE_EVENT_PHASES: readonly LiveEventPhase[] = freezeEnumValues(LIVE_EVENT_PHASE);
/** Runtime type guard for `LiveEventPhase`. */
export const isLiveEventPhase = createEnumGuard(LIVE_EVENT_PHASES);

/** Closed-world stream formats supported by `SourceLauncherPreset`. */
export const SOURCE_LAUNCHER_FORMAT = /*#__PURE__*/ Object.freeze({
  HLS: 'hls',
  DASH: 'dash',
  DIRECT: 'direct',
} as const);

/** Stream format for `SourceLauncherPreset`. */
export type SourceLauncherFormat =
  (typeof SOURCE_LAUNCHER_FORMAT)[keyof typeof SOURCE_LAUNCHER_FORMAT];
/** Ordered canonical source launcher formats. */
export const SOURCE_LAUNCHER_FORMATS: readonly SourceLauncherFormat[] =
  freezeEnumValues(SOURCE_LAUNCHER_FORMAT);
/** Runtime type guard for `SourceLauncherFormat`. */
export const isSourceLauncherFormat = createEnumGuard(SOURCE_LAUNCHER_FORMATS);

/** Closed-world actions emitted by `<sbc-end-slate>`. */
export const END_SLATE_ACTION = /*#__PURE__*/ Object.freeze({
  PLAY_NEXT: 'play-next',
  REPLAY: 'replay',
  BACK: 'back',
  SELECT_SIMILAR: 'select-similar',
} as const);

/** Action identifier emitted in `sbc-endslate-action`. */
export type EndSlateAction = (typeof END_SLATE_ACTION)[keyof typeof END_SLATE_ACTION];
/** Ordered canonical end-slate actions. */
export const END_SLATE_ACTIONS: readonly EndSlateAction[] = freezeEnumValues(END_SLATE_ACTION);
/** Runtime type guard for `EndSlateAction`. */
export const isEndSlateAction = createEnumGuard(END_SLATE_ACTIONS);

/** Closed-world action values for next-episode card controls. */
export const NEXT_EPISODE_ACTION = /*#__PURE__*/ Object.freeze({
  PLAY_NEXT: 'play-next',
  CANCEL: 'cancel',
  REPLAY: 'replay',
} as const);

/** Action identifier for `data-next-episode-action` buttons. */
export type NextEpisodeAction = (typeof NEXT_EPISODE_ACTION)[keyof typeof NEXT_EPISODE_ACTION];
/** Ordered canonical next-episode actions. */
export const NEXT_EPISODE_ACTIONS: readonly NextEpisodeAction[] = freezeEnumValues(NEXT_EPISODE_ACTION);
/** Runtime type guard for `NextEpisodeAction`. */
export const isNextEpisodeAction = createEnumGuard(NEXT_EPISODE_ACTIONS);
