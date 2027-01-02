import { KEYBOARD_KEY } from '@openwebclient/data-types/keyboard';
import { PLAYER_COMMAND, type PlayerCommand } from '@openwebclient/data-types/player';
import { SBC_EVENTS } from '@openwebclient/ui-tokens/events';

/** Canonical `sbc-*` custom DOM events emitted by `<sbc-video-player>` and its sub-elements. */
export const PLAYER_DOM_EVENT = /*#__PURE__*/ Object.freeze({
  ACTION: SBC_EVENTS.PLAYER_ACTION,
  TIMEUPDATE: 'sbc-player-timeupdate',
  ENDED: SBC_EVENTS.PLAYER_ENDED,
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
  ESCAPE: KEYBOARD_KEY.ESCAPE,
  ENTER: KEYBOARD_KEY.ENTER,
  SPACE: KEYBOARD_KEY.SPACE,
  ARROW_UP: KEYBOARD_KEY.ARROW_UP,
  ARROW_DOWN: KEYBOARD_KEY.ARROW_DOWN,
  ARROW_LEFT: KEYBOARD_KEY.ARROW_LEFT,
  ARROW_RIGHT: KEYBOARD_KEY.ARROW_RIGHT,
} as const);

/** Canonical numeric thresholds and timing constants for `<sbc-video-player>`. */
export const PLAYER_THRESHOLDS = /*#__PURE__*/ Object.freeze({
  SUBTITLE_UNAVAILABLE_RESET_MS: 4000,
  SEEK_STEP_SCRUBBER_SEC: 5,
  SEEK_STEP_STAGE_SEC: 10,
  VOLUME_STEP: 0.1,
  LABEL_MAX_LEN: 64,
} as const);

/** Canonical single-character and symbol shortcut keys handled by `<sbc-video-player>`. */
export const PLAYER_SHORTCUT_KEY = /*#__PURE__*/ Object.freeze({
  PLAY_PAUSE: 'k',
  MUTE: 'm',
  FULLSCREEN: 'f',
  THEATER: 't',
  PIP: 'p',
  HELP: '?',
  QOS: 'i',
  SPEED_DOWN_ALT: '<',
  SPEED_DOWN: '[',
  SPEED_UP_ALT: '>',
  SPEED_UP: ']',
  SKIP: 's',
  UNDO_SKIP: 'u',
  SEEK_BACK: 'j',
  SEEK_FWD: 'l',
  FRAME_BACK: ',',
  FRAME_FWD: '.',
  CAPTIONS: 'c',
} as const);

/** Builds a `<button data-cmd="...">` selector for a canonical player command. */
export const playerCommandSelector = (command: PlayerCommand): string =>
  `button[${PLAYER_DATA_ATTR.CMD}="${command}"]`;

/** Canonical control-row selectors queried by `<sbc-video-player>` keyboard focus navigation. */
export const PLAYER_CONTROL_SELECTOR = /*#__PURE__*/ Object.freeze({
  SEEK_BACK: playerCommandSelector(PLAYER_COMMAND.SEEK_BACK),
  SEEK_FORWARD: playerCommandSelector(PLAYER_COMMAND.SEEK_FORWARD),
  DOWNLOAD: playerCommandSelector(PLAYER_COMMAND.DOWNLOAD),
} as const);
