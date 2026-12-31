const freezeEnumValues = <T extends string>(obj: Readonly<Record<string, T>>): readonly T[] =>
  Object.freeze(Object.values<T>(obj));

const createEnumGuard = <T extends string>(vals: readonly T[]): ((value: unknown) => value is T) => {
  const set = new Set<string>(vals);
  return (value: unknown): value is T => typeof value === 'string' && set.has(value);
};

/** Closed-world viewport fit modes for `<sbc-book-reader>`. */
export const BOOK_READER_FIT_MODE = Object.freeze({
  HEIGHT: 'height',
  WIDTH: 'width',
  CUSTOM: 'custom',
} as const);
export type BookReaderFitMode = (typeof BOOK_READER_FIT_MODE)[keyof typeof BOOK_READER_FIT_MODE];
export const BOOK_READER_FIT_MODES: readonly BookReaderFitMode[] = freezeEnumValues(BOOK_READER_FIT_MODE);
export const isBookReaderFitMode = createEnumGuard(BOOK_READER_FIT_MODES);

/** Closed-world digital book and comic archive formats for `<sbc-book-reader>`. */
export const BOOK_READER_FORMAT = Object.freeze({
  EPUB: 'epub',
  PDF: 'pdf',
  CBZ: 'cbz',
  CBR: 'cbr',
} as const);
export type BookReaderFormat = (typeof BOOK_READER_FORMAT)[keyof typeof BOOK_READER_FORMAT];
export const BOOK_READER_FORMATS: readonly BookReaderFormat[] = freezeEnumValues(BOOK_READER_FORMAT);
export const isBookReaderFormat = createEnumGuard(BOOK_READER_FORMATS);

/** Closed-world reading directions for `<sbc-book-reader>`. */
export const BOOK_READER_DIRECTION = Object.freeze({
  LTR: 'ltr',
  RTL: 'rtl',
} as const);
export type BookReaderDirection = (typeof BOOK_READER_DIRECTION)[keyof typeof BOOK_READER_DIRECTION];
export const BOOK_READER_DIRECTIONS: readonly BookReaderDirection[] = freezeEnumValues(BOOK_READER_DIRECTION);
export const isBookReaderDirection = createEnumGuard(BOOK_READER_DIRECTIONS);

/** Closed-world page layout modes for `<sbc-book-reader>`. */
export const BOOK_READER_MODE = Object.freeze({
  SINGLE: 'single',
  SPREAD: 'spread',
  SCROLL: 'scroll',
} as const);
export type BookReaderMode = (typeof BOOK_READER_MODE)[keyof typeof BOOK_READER_MODE];
export const BOOK_READER_MODES: readonly BookReaderMode[] = freezeEnumValues(BOOK_READER_MODE);
export const isBookReaderMode = createEnumGuard(BOOK_READER_MODES);

/** Closed-world interactive stage tap/click zones for `<sbc-book-reader>`. */
export const BOOK_READER_ZONE = Object.freeze({
  LEFT: 'left',
  CENTER: 'center',
  RIGHT: 'right',
} as const);
export type BookReaderZone = (typeof BOOK_READER_ZONE)[keyof typeof BOOK_READER_ZONE];
export const BOOK_READER_ZONES: readonly BookReaderZone[] = freezeEnumValues(BOOK_READER_ZONE);
export const isBookReaderZone = createEnumGuard(BOOK_READER_ZONES);

/** Canonical custom events emitted by `<sbc-book-reader>`. */
export const BOOK_READER_EVENT = Object.freeze({
  LOADED: 'sbc-reader-loaded',
  PROGRESS: 'sbc-reader-progress',
  CHAPTER: 'sbc-reader-chapter',
  CLOSE: 'sbc-reader-close',
} as const);

/** Canonical `data-action` values inside `<sbc-book-reader>`. */
export const BOOK_READER_ACTION = Object.freeze({
  BACK: 'back',
  PREV_CHAPTER: 'prev-chapter',
  NEXT_CHAPTER: 'next-chapter',
  END_NEXT_CHAPTER: 'end-next-chapter',
  FULLSCREEN: 'fullscreen',
  MODE: 'mode',
  DIR: 'dir',
  FIT: 'fit',
  ZOOM_IN: 'zoom-in',
  ZOOM_OUT: 'zoom-out',
  SCRUBBER: 'scrubber',
  CHAPTER: 'chapter',
} as const);

/** Canonical keyboard and Smart TV LRUD `.key` values handled by `<sbc-book-reader>`. */
export const BOOK_READER_KEY = Object.freeze({
  ESCAPE: 'Escape',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  ENTER: 'Enter',
  SPACE: ' ',
  PAGE_DOWN: 'PageDown',
  PAGE_UP: 'PageUp',
  HOME: 'Home',
  END: 'End',
  ZOOM_IN: '+',
  ZOOM_IN_EQ: '=',
  ZOOM_OUT: '-',
  ZOOM_OUT_UNDERSCORE: '_',
} as const);

/** Canonical `data-*` attribute hooks inside `<sbc-book-reader>`. */
export const BOOK_READER_ATTR = Object.freeze({
  ACTION: 'data-action',
  ZONE: 'data-zone',
  STAGE: 'data-reader-stage',
  FOCUSABLE: 'data-focusable',
  PAGE: 'data-page',
  TOOLBAR: 'data-reader-toolbar',
  SCRUBBER: 'data-reader-scrubber',
} as const);
