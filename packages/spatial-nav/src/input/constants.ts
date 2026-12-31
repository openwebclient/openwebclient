/**
 * Canonical input actions normalized across keyboard, Smart TV remotes,
 * spatial D-pad navigation, and standard gamepads.
 */
export const INPUT_ACTIONS = Object.freeze({
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
  SELECT: 'select',
  BACK: 'back',
  PLAY: 'play',
  PAUSE: 'pause',
  PLAY_PAUSE: 'play_pause',
  STOP: 'stop',
  EXIT: 'exit',
  REWIND: 'rewind',
  FAST_FORWARD: 'fast_forward',
  TAB_PREV: 'tab_prev',
  TAB_NEXT: 'tab_next',
  MENU: 'menu',
} as const);

export type InputAction = (typeof INPUT_ACTIONS)[keyof typeof INPUT_ACTIONS];

const A = INPUT_ACTIONS;

/**
 * Standard DOM `KeyboardEvent.key` values mapped to normalized input actions.
 */
export const KEY_TO_ACTION: Readonly<Record<string, InputAction>> = Object.freeze({
  ArrowUp: A.UP,
  ArrowDown: A.DOWN,
  ArrowLeft: A.LEFT,
  ArrowRight: A.RIGHT,
  Enter: A.SELECT,
  Escape: A.BACK,
  Backspace: A.BACK,
  MediaPlay: A.PLAY,
  MediaPause: A.PAUSE,
  MediaPlayPause: A.PLAY_PAUSE,
  MediaStop: A.STOP,
  MediaRewind: A.REWIND,
  MediaFastForward: A.FAST_FORWARD,
});

/**
 * Legacy numeric `keyCode` fallback table covering desktop browsers plus
 * Tizen (`10009`, `10252`) and webOS (`461`, `415`, `412`, `417`) remote keys.
 */
export const KEYCODE_TO_ACTION: Readonly<Record<number, InputAction>> = Object.freeze({
  38: A.UP,
  40: A.DOWN,
  37: A.LEFT,
  39: A.RIGHT,
  13: A.SELECT,
  27: A.BACK,
  10009: A.BACK,
  10182: A.EXIT,
  461: A.BACK,
  415: A.PLAY,
  19: A.PAUSE,
  413: A.STOP,
  412: A.REWIND,
  417: A.FAST_FORWARD,
  10252: A.PLAY_PAUSE,
});

export const DEFAULT_GAMEPAD_DEADZONE = 0.65;
export const DEFAULT_GAMEPAD_REPEAT_DELAY_MS = 350;
export const DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS = 150;

/**
 * W3C Standard Gamepad button indices mapped to normalized navigation and media actions.
 */
export const GAMEPAD_BUTTON_TO_ACTION: Readonly<Record<number, InputAction>> = Object.freeze({
  0: A.SELECT,
  1: A.BACK,
  4: A.TAB_PREV,
  5: A.TAB_NEXT,
  6: A.REWIND,
  7: A.FAST_FORWARD,
  9: A.MENU,
  12: A.UP,
  13: A.DOWN,
  14: A.LEFT,
  15: A.RIGHT,
});
