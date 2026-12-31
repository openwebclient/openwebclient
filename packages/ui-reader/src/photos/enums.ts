/** Canonical custom events emitted by `<sbc-photo-viewer>`. */
export const PHOTO_VIEWER_EVENT = Object.freeze({
  ACTION: 'sbc-photo-action',
} as const);

/** Canonical action kinds and `data-action` hooks inside `<sbc-photo-viewer>`. */
export const PHOTO_VIEWER_ACTION = Object.freeze({
  NAVIGATE: 'navigate',
  SLIDESHOW: 'slideshow',
  PREV: 'prev',
  NEXT: 'next',
  FULLSCREEN: 'fullscreen',
} as const);

/** Canonical keyboard `.key` values handled by `<sbc-photo-viewer>`. */
export const PHOTO_VIEWER_KEY = Object.freeze({
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
} as const);

/** Canonical `data-*` attribute hooks inside `<sbc-photo-viewer>`. */
export const PHOTO_VIEWER_ATTR = Object.freeze({
  ACTION: 'data-action',
} as const);
