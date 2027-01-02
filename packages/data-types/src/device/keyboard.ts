/** Canonical W3C `KeyboardEvent.key` values used across OpenClient keyboard and 10-foot LRUD controllers. */
export const KEYBOARD_KEY = /*#__PURE__*/ Object.freeze({
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  ARROW_UP: 'ArrowUp',
  END: 'End',
  ENTER: 'Enter',
  ESCAPE: 'Escape',
  HOME: 'Home',
  MEDIA_PLAY_PAUSE: 'MediaPlayPause',
  SPACE: ' ',
  TAB: 'Tab',
} as const);

/** Union of canonical `KEYBOARD_KEY` values. */
export type KeyboardKey = (typeof KEYBOARD_KEY)[keyof typeof KEYBOARD_KEY];
