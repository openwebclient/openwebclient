/** Canonical fallback defaults for shared comic/manga reader views and catalog mappers. */
export const READER_DEFAULTS = /*#__PURE__*/ Object.freeze({
  readingDirection: 'ltr',
  format: 'cbz',
  detailsPathPrefix: '/details/',
  readerPathPrefix: '/reader/',
  comicsPath: '/comics',
  fitMode: 'height',
  hudVisible: true,
} as const);

/** Shape of `READER_DEFAULTS`. */
export type ReaderDefaults = typeof READER_DEFAULTS;
