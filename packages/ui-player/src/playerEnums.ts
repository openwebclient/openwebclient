import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Closed-world loading overlay phases for `<sbc-video-player>`. */
export const LOADING_STATE = /*#__PURE__*/ Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  SEEKING: 'seeking',
  BUFFERING: 'buffering',
} as const);

/** Visible loading overlay phase for initial stream load, scrubbing/seeking, and buffering stalls. */
export type LoadingState = (typeof LOADING_STATE)[keyof typeof LOADING_STATE];
/** Ordered canonical loading states. */
export const LOADING_STATES: readonly LoadingState[] = freezeEnumValues(LOADING_STATE);
/** Runtime type guard for `LoadingState`. */
export const isLoadingState = createEnumGuard(LOADING_STATES);

/** Closed-world skip mode / trigger values for `<sbc-video-player>`. */
export const PLAYER_SKIP_MODE = /*#__PURE__*/ Object.freeze({
  MANUAL: 'manual',
  AUTO: 'auto',
} as const);

/** Automatic skip behavior persisted for `<sbc-video-player>` intro/outro segments. */
export type PlayerSkipMode = (typeof PLAYER_SKIP_MODE)[keyof typeof PLAYER_SKIP_MODE];
/** Ordered canonical skip modes. */
export const PLAYER_SKIP_MODES: readonly PlayerSkipMode[] = freezeEnumValues(PLAYER_SKIP_MODE);
/** Runtime type guard for `PlayerSkipMode`. */
export const isPlayerSkipMode = createEnumGuard(PLAYER_SKIP_MODES);

/** Closed-world skip trigger values (alias of `PLAYER_SKIP_MODE`). */
export const SKIP_TRIGGER = PLAYER_SKIP_MODE;
/** Trigger that caused a skip seek, distinguishing automatic and user-initiated skips. */
export type SkipTrigger = PlayerSkipMode;
/** Ordered canonical skip triggers. */
export const SKIP_TRIGGERS: readonly SkipTrigger[] = PLAYER_SKIP_MODES;
/** Runtime type guard for `SkipTrigger`. */
export const isSkipTrigger = isPlayerSkipMode;

/** Closed-world adaptive quality ceiling presets for `<sbc-video-player>`. */
export const PLAYER_QUALITY_CEILING = /*#__PURE__*/ Object.freeze({
  AUTO: 'auto',
  P480: '480p',
  P720: '720p',
  P1080: '1080p',
  P2160: '2160p',
} as const);

/** Maximum adaptive video quality ceiling persisted for `<sbc-video-player>`. */
export type PlayerQualityCeiling = (typeof PLAYER_QUALITY_CEILING)[keyof typeof PLAYER_QUALITY_CEILING];
/** Ordered canonical quality ceilings. */
export const PLAYER_QUALITY_CEILINGS: readonly PlayerQualityCeiling[] = freezeEnumValues(PLAYER_QUALITY_CEILING);
/** Runtime type guard for `PlayerQualityCeiling`. */
export const isPlayerQualityCeiling = createEnumGuard(PLAYER_QUALITY_CEILINGS);

/** Closed-world semantic classification for skip segments. */
export const SKIP_SEGMENT_KIND = /*#__PURE__*/ Object.freeze({
  INTRO: 'intro',
  RECAP: 'recap',
  OUTRO: 'outro',
  SEGMENT: 'segment',
} as const);

/** Semantic classification inferred from a `SkipSegment` label. */
export type SkipSegmentKind = (typeof SKIP_SEGMENT_KIND)[keyof typeof SKIP_SEGMENT_KIND];
/** Ordered canonical skip segment kinds. */
export const SKIP_SEGMENT_KINDS: readonly SkipSegmentKind[] = freezeEnumValues(SKIP_SEGMENT_KIND);
/** Runtime type guard for `SkipSegmentKind`. */
export const isSkipSegmentKind = createEnumGuard(SKIP_SEGMENT_KINDS);

/** Closed-world subtitle load error kinds. */
export const SUBTITLE_LOAD_ERROR_KIND = /*#__PURE__*/ Object.freeze({
  FETCH_ERROR: 'fetch-error',
  PARSE_ERROR: 'parse-error',
  RENDER_ERROR: 'render-error',
  BITMAP_BURNIN_REQUIRED: 'bitmap-burnin-required',
  EXTRACTION_FAILED: 'extraction-failed',
} as const);

/** Structured subtitle load error classification. */
export type SubtitleLoadErrorKind = (typeof SUBTITLE_LOAD_ERROR_KIND)[keyof typeof SUBTITLE_LOAD_ERROR_KIND];
/** Ordered canonical subtitle load error kinds. */
export const SUBTITLE_LOAD_ERROR_KINDS: readonly SubtitleLoadErrorKind[] = freezeEnumValues(SUBTITLE_LOAD_ERROR_KIND);
/** Runtime type guard for `SubtitleLoadErrorKind`. */
export const isSubtitleLoadErrorKind = createEnumGuard(SUBTITLE_LOAD_ERROR_KINDS);

/** Closed-world subtitle pipeline status kinds. */
export const SUBTITLE_STATUS_KIND = /*#__PURE__*/ Object.freeze({
  OFF: 'off',
  ACTIVE_CUES: 'active-cues',
  ACTIVE_NATIVE: 'active-native',
  ACTIVE_ASS: 'active-ass',
  FALLBACK_ACTIVE: 'fallback-active',
  SOURCE_UNAVAILABLE: 'source-unavailable',
  ...SUBTITLE_LOAD_ERROR_KIND,
} as const);

/** Diagnostic classification distinguishing missing subtitle sources from fetch, parse, or render failures. */
export type SubtitleStatusKind = (typeof SUBTITLE_STATUS_KIND)[keyof typeof SUBTITLE_STATUS_KIND];
/** Ordered canonical subtitle status kinds. */
export const SUBTITLE_STATUS_KINDS: readonly SubtitleStatusKind[] = freezeEnumValues(SUBTITLE_STATUS_KIND);
/** Runtime type guard for `SubtitleStatusKind`. */
export const isSubtitleStatusKind = createEnumGuard(SUBTITLE_STATUS_KINDS);

/** Closed-world caption/subtitle off-sentinel mode for `<sbc-video-player>`. */
export const CAPTION_TRACK_MODE = /*#__PURE__*/ Object.freeze({
  OFF: 'off',
} as const);

/** Canonical caption/subtitle off-sentinel mode. */
export type CaptionTrackMode = (typeof CAPTION_TRACK_MODE)[keyof typeof CAPTION_TRACK_MODE];
/** Ordered canonical caption track modes. */
export const CAPTION_TRACK_MODES: readonly CaptionTrackMode[] = freezeEnumValues(CAPTION_TRACK_MODE);
/** Runtime type guard for `CaptionTrackMode`. */
export const isCaptionTrackMode = createEnumGuard(CAPTION_TRACK_MODES);

/** Closed-world subtitle delivery source kinds. */
export const SUBTITLE_SOURCE_KIND = /*#__PURE__*/ Object.freeze({
  NONE: 'none',
  SIDECAR_VTT: 'sidecar-vtt',
  SIDECAR_ASS: 'sidecar-ass',
  EMBEDDED_STREAM: 'embedded-stream',
} as const);

/** Source kind for `SubtitleDiagnostics`. */
export type SubtitleSourceKind = (typeof SUBTITLE_SOURCE_KIND)[keyof typeof SUBTITLE_SOURCE_KIND];
/** Ordered canonical subtitle source kinds. */
export const SUBTITLE_SOURCE_KINDS: readonly SubtitleSourceKind[] = freezeEnumValues(SUBTITLE_SOURCE_KIND);
/** Runtime type guard for `SubtitleSourceKind`. */
export const isSubtitleSourceKind = createEnumGuard(SUBTITLE_SOURCE_KINDS);
