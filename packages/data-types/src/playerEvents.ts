/** Canonical namespace prefix for legacy/primary `player:*` EventBus events. */
export const PLAYER_EVENT_PREFIX = 'player:' as const;

/** Canonical namespace prefix for mirrored `playback:*` EventBus events. */
export const PLAYBACK_EVENT_PREFIX = 'playback:' as const;

/**
 * Canonical `player:*` EventBus event identifiers emitted by the playback engine,
 * adaptive streaming drivers, QoS tracker, and stream keep-alive plugin.
 */
export const PLAYER_EVENT = /*#__PURE__*/ Object.freeze({
  CONCURRENCY_LIMIT: 'player:concurrency-limit',
  LOADED: 'player:loaded',
  SEEK_BLOCKED: 'player:seek-blocked',
  TIMEUPDATE: 'player:timeupdate',
  PLAY: 'player:play',
  PAUSE: 'player:pause',
  SKIP: 'player:skip',
  STOPPED: 'player:stopped',
  AD_START: 'player:ad-start',
  AD_END: 'player:ad-end',
  AUDIO_CHANGE: 'player:audio-change',
  SUBTITLE_CHANGE: 'player:subtitle-change',
  RATE_CHANGE: 'player:rate-change',
  SUBTITLE_STYLE_CHANGE: 'player:subtitle-style-change',
  HEARTBEAT: 'player:heartbeat',
  ENDED: 'player:ended',
  GAP_JUMPED: 'player:gap-jumped',
  ABR_SWITCH: 'player:abr-switch',
  TRACKS_CHANGED: 'player:tracks-changed',
  SHAKA_ERROR: 'player:shaka-error',
  TRANSCODE_FALLBACK: 'player:transcode-fallback',
  DECODE_ERROR: 'player:decode-error',
  ERROR: 'player:error',
} as const);

/** Canonical HTML5 video element EventBus event identifiers. */
export const VIDEO_EVENT = /*#__PURE__*/ Object.freeze({
  ERROR: 'video:error',
} as const);

/** Canonical `video:error` EventBus event identifier. */
export const VIDEO_ERROR_EVENT = VIDEO_EVENT.ERROR;

/** Union of all canonical `player:*` EventBus event strings. */
export type PlayerEvent = (typeof PLAYER_EVENT)[keyof typeof PLAYER_EVENT];

/** Immutable list of all canonical `player:*` EventBus event strings. */
export const PLAYER_EVENTS: readonly PlayerEvent[] = /*#__PURE__*/ Object.freeze(
  Object.values(PLAYER_EVENT),
);

const PLAYER_EVENT_SET: ReadonlySet<string> = new Set<string>(PLAYER_EVENTS);

/** Type guard checking whether an unknown value is a canonical `PlayerEvent`. */
export const isPlayerEvent = (value: unknown): value is PlayerEvent =>
  typeof value === 'string' && PLAYER_EVENT_SET.has(value);
