/** Canonical closed-world lifecycle states of the media playback engine. */
export const PLAYBACK_STATUS = /*#__PURE__*/ Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  BUFFERING: 'buffering',
  AD_BREAK: 'ad-break',
  ENDED: 'ended',
  ERROR: 'error',
} as const);

/** Union of all canonical `PlaybackState.status` values. */
export type PlaybackStatus = (typeof PLAYBACK_STATUS)[keyof typeof PLAYBACK_STATUS];

/** Ordered canonical playback status values for runtime guards and schema validation. */
export const PLAYBACK_STATUSES: readonly PlaybackStatus[] = /*#__PURE__*/ Object.freeze(
  Object.values(PLAYBACK_STATUS),
);

const PLAYBACK_STATUS_SET: ReadonlySet<string> = new Set<string>(PLAYBACK_STATUSES);

/** Type guard checking whether an unknown value is a canonical `PlaybackStatus`. */
export const isPlaybackStatus = (value: unknown): value is PlaybackStatus =>
  typeof value === 'string' && PLAYBACK_STATUS_SET.has(value);

/** Canonical closed-world media delivery methods negotiated with the backend. */
export const PLAY_METHOD = /*#__PURE__*/ Object.freeze({
  DIRECT_PLAY: 'DirectPlay',
  DIRECT_STREAM: 'DirectStream',
  TRANSCODE: 'Transcode',
} as const);

/** Union of all canonical media play methods. */
export type PlayMethod = (typeof PLAY_METHOD)[keyof typeof PLAY_METHOD];

/** Ordered canonical play method values for runtime guards and schema validation. */
export const PLAY_METHODS: readonly PlayMethod[] = /*#__PURE__*/ Object.freeze(
  Object.values(PLAY_METHOD),
);

const PLAY_METHOD_SET: ReadonlySet<string> = new Set<string>(PLAY_METHODS);

/** Type guard checking whether an unknown value is a canonical `PlayMethod`. */
export const isPlayMethod = (value: unknown): value is PlayMethod =>
  typeof value === 'string' && PLAY_METHOD_SET.has(value);

/** Canonical HTML5 `MediaError` numeric codes (`1..4`). */
export const MEDIA_ERROR_CODE = /*#__PURE__*/ Object.freeze({
  ABORTED: 1,
  NETWORK: 2,
  DECODE: 3,
  SRC_NOT_SUPPORTED: 4,
} as const);

/** Union of all canonical HTML5 `MediaError` numeric codes. */
export type MediaErrorCode = (typeof MEDIA_ERROR_CODE)[keyof typeof MEDIA_ERROR_CODE];

/** Ordered canonical HTML5 `MediaError` numeric codes. */
export const MEDIA_ERROR_CODES: readonly MediaErrorCode[] = /*#__PURE__*/ Object.freeze(
  Object.values(MEDIA_ERROR_CODE),
);

const MEDIA_ERROR_CODE_SET: ReadonlySet<number> = new Set<number>(MEDIA_ERROR_CODES);

/** Type guard checking whether an unknown value is a canonical `MediaErrorCode`. */
export const isMediaErrorCode = (value: unknown): value is MediaErrorCode =>
  typeof value === 'number' && MEDIA_ERROR_CODE_SET.has(value);

/** Canonical HTML5 `MediaError` symbolic names. */
export const MEDIA_ERROR_NAME = /*#__PURE__*/ Object.freeze({
  DECODE: 'MEDIA_ERR_DECODE',
} as const);
