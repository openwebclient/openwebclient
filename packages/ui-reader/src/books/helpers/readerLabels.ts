/** Closed-world i18n-ready UI copy keys for `<sbc-book-reader>`. */
export const READER_LABEL_KEY = /*#__PURE__*/ Object.freeze({
  READER_ARIA: 'reader.title',
  BACK_ARIA: 'reader.backAria',
  BACK_TEXT: 'reader.backText',
  DEFAULT_SERIES: 'reader.defaultSeries',
  PREV_CHAPTER: 'reader.prevChapter',
  SELECT_CHAPTER_ARIA: 'reader.selectChapterAria',
  NEXT_CHAPTER: 'reader.nextChapter',
  TOGGLE_DIR_TITLE: 'reader.toggleDirTitle',
  TOGGLE_MODE_TITLE: 'reader.toggleModeTitle',
  MODE_SINGLE: 'reader.modeSingle',
  MODE_SPREAD: 'reader.modeSpread',
  TOGGLE_FIT_TITLE: 'reader.toggleFitTitle',
  FIT_PREFIX: 'reader.fitPrefix',
  FIT_WIDTH: 'reader.fitWidth',
  FIT_HEIGHT: 'reader.fitHeight',
  ZOOM_OUT_ARIA: 'reader.zoomOutAria',
  ZOOM_IN_ARIA: 'reader.zoomInAria',
  FULLSCREEN_ARIA: 'reader.fullscreenAria',
  FULLSCREEN_TEXT: 'reader.fullscreenText',
  STAGE_ARIA: 'reader.stageAria',
  NEXT_PAGE_ARIA: 'reader.nextPageAria',
  PREV_PAGE_ARIA: 'reader.prevPageAria',
  TOGGLE_CONTROLS_ARIA: 'reader.toggleControlsAria',
  PAGE_SCRUBBER_ARIA: 'reader.pageScrubberAria',
  PAGE_PREFIX: 'reader.pagePrefix',
  END_NEXT_CHAPTER: 'reader.endNextChapter',
} as const);

/** Union of all canonical `<sbc-book-reader>` UI copy keys. */
export type ReaderLabelKey = (typeof READER_LABEL_KEY)[keyof typeof READER_LABEL_KEY];

/** Ordered canonical `<sbc-book-reader>` UI copy keys. */
export const READER_LABEL_KEYS: readonly ReaderLabelKey[] = Object.freeze(Object.values(READER_LABEL_KEY));

const READER_LABEL_KEY_SET = new Set<string>(READER_LABEL_KEYS);

/** Runtime type guard for `ReaderLabelKey`. */
export const isReaderLabelKey = (value: unknown): value is ReaderLabelKey =>
  typeof value === 'string' && READER_LABEL_KEY_SET.has(value);

/** Optional i18n translator callback for `<sbc-book-reader>` copy keys. */
export type ReaderLabelTranslator = (key: ReaderLabelKey) => string | undefined;

/** Default English UI copy catalog for `<sbc-book-reader>`. */
export const DEFAULT_READER_LABELS: Readonly<Record<ReaderLabelKey, string>> = Object.freeze({
  [READER_LABEL_KEY.READER_ARIA]: 'Book & Comic Reader',
  [READER_LABEL_KEY.BACK_ARIA]: 'Back to series details',
  [READER_LABEL_KEY.BACK_TEXT]: 'Details',
  [READER_LABEL_KEY.DEFAULT_SERIES]: 'Reader',
  [READER_LABEL_KEY.PREV_CHAPTER]: 'Prev Ch.',
  [READER_LABEL_KEY.SELECT_CHAPTER_ARIA]: 'Select chapter',
  [READER_LABEL_KEY.NEXT_CHAPTER]: 'Next Ch.',
  [READER_LABEL_KEY.TOGGLE_DIR_TITLE]: 'Toggle reading direction',
  [READER_LABEL_KEY.TOGGLE_MODE_TITLE]: 'Toggle single or two-page spread',
  [READER_LABEL_KEY.MODE_SINGLE]: 'Single',
  [READER_LABEL_KEY.MODE_SPREAD]: 'Spread',
  [READER_LABEL_KEY.TOGGLE_FIT_TITLE]: 'Toggle Fit Height / Fit Width',
  [READER_LABEL_KEY.FIT_PREFIX]: 'Fit:',
  [READER_LABEL_KEY.FIT_WIDTH]: 'Width',
  [READER_LABEL_KEY.FIT_HEIGHT]: 'Height',
  [READER_LABEL_KEY.ZOOM_OUT_ARIA]: 'Zoom out',
  [READER_LABEL_KEY.ZOOM_IN_ARIA]: 'Zoom in',
  [READER_LABEL_KEY.FULLSCREEN_ARIA]: 'Toggle fullscreen',
  [READER_LABEL_KEY.FULLSCREEN_TEXT]: 'Fullscreen',
  [READER_LABEL_KEY.STAGE_ARIA]: 'Reading stage: Arrow keys turn pages, click center to toggle controls',
  [READER_LABEL_KEY.NEXT_PAGE_ARIA]: 'Next page',
  [READER_LABEL_KEY.PREV_PAGE_ARIA]: 'Previous page',
  [READER_LABEL_KEY.TOGGLE_CONTROLS_ARIA]: 'Toggle reader controls',
  [READER_LABEL_KEY.PAGE_SCRUBBER_ARIA]: 'Page scrubber',
  [READER_LABEL_KEY.PAGE_PREFIX]: 'Page',
  [READER_LABEL_KEY.END_NEXT_CHAPTER]: 'Next Chapter',
});

/** Resolves a `<sbc-book-reader>` UI label through an optional translator with English fallback. */
export const resolveReaderLabel = (key: ReaderLabelKey, t?: ReaderLabelTranslator): string =>
  t?.(key) ?? DEFAULT_READER_LABELS[key];
