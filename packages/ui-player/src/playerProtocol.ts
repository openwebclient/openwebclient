/** Canonical `sbc-*` custom DOM events emitted by `<sbc-video-player>` and its sub-elements. */
export const PLAYER_DOM_EVENT = /*#__PURE__*/ Object.freeze({
  ACTION: 'sbc-player-action',
  TIMEUPDATE: 'sbc-player-timeupdate',
  ENDED: 'sbc-player-ended',
  OPEN_URL: 'sbc-player-open-url',
  AUTOPLAY_CHANGE: 'sbc-autoplay-change',
  SUBTITLE_STATUS: 'sbc-subtitle-status',
  SKIP_SEGMENT: 'sbc-skip-segment',
  AUTO_SKIP: 'sbc-auto-skip',
  SKIP_OUTRO: 'sbc-skip-outro',
  SKIP_UNDO: 'sbc-skip-undo',
  SKIP_MODE_CHANGE: 'sbc-skip-mode-change',
  JUMP_LIVE: 'sbc-jump-live',
  LIVE_ENDED: 'sbc-live-ended',
} as const);

/** Canonical `data-*` attribute hooks read/written by `<sbc-video-player>` controllers. */
export const PLAYER_DATA_ATTR = /*#__PURE__*/ Object.freeze({
  CMD: 'data-cmd',
  FULLSCREEN: 'data-fullscreen',
  HUD_HIDDEN: 'data-hud-hidden',
  URL_OPEN: 'data-url-open',
  QOS_OPEN: 'data-qos-open',
  SETTINGS_OPEN: 'data-settings-open',
  MUTED: 'data-muted',
  SEGMENT_TYPE: 'data-segment-type',
} as const);

/** Canonical keyboard `.key` constants handled by `<sbc-video-player>` controllers. */
export const PLAYER_KEY = /*#__PURE__*/ Object.freeze({
  ESCAPE: 'Escape',
  ENTER: 'Enter',
  SPACE: ' ',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
} as const);

/** Canonical numeric thresholds and timing constants for `<sbc-video-player>`. */
export const PLAYER_THRESHOLDS = /*#__PURE__*/ Object.freeze({
  SUBTITLE_UNAVAILABLE_RESET_MS: 4000,
  SEEK_STEP_SCRUBBER_SEC: 5,
  SEEK_STEP_STAGE_SEC: 10,
  VOLUME_STEP: 0.1,
  LABEL_MAX_LEN: 64,
} as const);
