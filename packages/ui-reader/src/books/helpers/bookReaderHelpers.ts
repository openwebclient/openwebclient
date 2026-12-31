import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import {
  BOOK_READER_ATTR,
  BOOK_READER_DIRECTION,
  BOOK_READER_KEY,
  BOOK_READER_MODE,
  BOOK_READER_ZONE,
  type BookReaderDirection,
  type BookReaderFitMode,
  type BookReaderFormat,
  type BookReaderMode,
  type BookReaderZone,
} from './bookReaderEnums.ts';

export type { BookReaderDirection, BookReaderFitMode, BookReaderFormat, BookReaderMode, BookReaderZone };

/** Single decoded book or comic page entry. */
export interface BookReaderPage {
  index: number;
  text?: string;
  imageUrl?: string;
  chapterTitle?: string;
}

/** Chapter entry displayed in the Viz-style reader chapter switcher. */
export interface BookReaderChapterOption {
  readonly id: string;
  readonly title: string;
  readonly chapterNumber?: number;
}

/** Decoded book or comic page list, active page index, direction, zoom, and layout mode. */
export interface BookReaderState {
  title: string;
  seriesId?: string;
  seriesTitle?: string;
  chapterId?: string;
  chapterTitle?: string;
  chapters?: ReadonlyArray<BookReaderChapterOption>;
  attribution?: string;
  format?: BookReaderFormat;
  readingDirection?: BookReaderDirection;
  pages: ReadonlyArray<BookReaderPage>;
  currentPage?: number;
  zoomPct?: number;
  readingMode?: BookReaderMode;
  fitMode?: BookReaderFitMode;
  hudVisible?: boolean;
}

/** Normalized LRUD or keyboard command resolved from a reader stage keydown event. */
export type ReaderStageCommand =
  | { kind: 'page'; nextPage: number }
  | { kind: 'zoom'; zoomPct: number }
  | { kind: 'close' }
  | null;

/** Computes the clamped page index step for single or two-page spread mode. */
export const computeReaderStep = (
  currentPage: number,
  totalPages: number,
  deltaPages: number,
  readingMode: BookReaderState['readingMode'],
): number => {
  const step = readingMode === BOOK_READER_MODE.SPREAD ? 2 : 1;
  const maxPage = Math.max(0, totalPages - 1);
  return Math.max(0, Math.min(maxPage, currentPage + deltaPages * step));
};

/** Resolves a click on the left or right stage turn zone into a clamped next page index. */
export const resolveZoneStepPage = (
  zone: Exclude<BookReaderZone, typeof BOOK_READER_ZONE.CENTER>,
  state: BookReaderState,
): number => {
  const total = Math.max(1, state.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, state.currentPage ?? 0));
  const isRtl = state.readingDirection === BOOK_READER_DIRECTION.RTL;
  const delta = zone === BOOK_READER_ZONE.LEFT ? (isRtl ? 1 : -1) : (isRtl ? -1 : 1);
  return computeReaderStep(pageIdx, total, delta, state.readingMode);
};

/** Maps a keyboard or Smart TV LRUD key on the reading stage into a page/zoom command. */
export const resolveStageKeyCommand = (key: string, state: BookReaderState): ReaderStageCommand => {
  const total = Math.max(1, state.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, state.currentPage ?? 0));
  const zoom = Math.max(50, Math.min(250, state.zoomPct ?? 100));
  const isRtl = state.readingDirection === BOOK_READER_DIRECTION.RTL;

  if (key === BOOK_READER_KEY.ARROW_RIGHT) return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, isRtl ? -1 : 1, state.readingMode) };
  if (key === BOOK_READER_KEY.ARROW_LEFT) return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, isRtl ? 1 : -1, state.readingMode) };
  if (key === BOOK_READER_KEY.ENTER || key === BOOK_READER_KEY.SPACE || key === BOOK_READER_KEY.PAGE_DOWN) return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, 1, state.readingMode) };
  if (key === BOOK_READER_KEY.PAGE_UP) return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, -1, state.readingMode) };
  if (key === BOOK_READER_KEY.HOME) return { kind: 'page', nextPage: 0 };
  if (key === BOOK_READER_KEY.END) return { kind: 'page', nextPage: total - 1 };

  if (key === BOOK_READER_KEY.ZOOM_IN || key === BOOK_READER_KEY.ZOOM_IN_EQ) return { kind: 'zoom', zoomPct: Math.min(250, zoom + 15) };
  if (key === BOOK_READER_KEY.ZOOM_OUT || key === BOOK_READER_KEY.ZOOM_OUT_UNDERSCORE) return { kind: 'zoom', zoomPct: Math.max(50, zoom - 15) };
  return null;
};

/** Renders single-page or side-by-side two-page spread markup respecting RTL manga page order. */
export const renderReaderPagesHtml = (
  pages: ReadonlyArray<BookReaderPage>,
  pageIdx: number,
  readingMode: BookReaderState['readingMode'],
  readingDirection: BookReaderDirection,
): string => {
  const first = pages[pageIdx];
  const second = readingMode === BOOK_READER_MODE.SPREAD ? pages[pageIdx + 1] : undefined;
  const visible = second ? (readingDirection === BOOK_READER_DIRECTION.RTL ? [second, first] : [first, second]) : [first];

  return visible
    .filter((entry): entry is BookReaderPage => Boolean(entry))
    .map((entry, idx) => {
      const displayNum = (entry.index ?? pageIdx + idx) + 1;
      const media = entry.imageUrl
        ? `<img src="${escapeHtml(entry.imageUrl)}" alt="Page ${displayNum}" class="sheet-img" decoding="async" />`
        : `<div class="sheet-text" aria-label="Page ${displayNum}"><p>${escapeHtml(entry.text || 'No pages loaded.')}</p></div>`;
      return `<div class="sheet" ${BOOK_READER_ATTR.PAGE}="${displayNum}">${media}</div>`;
    })
    .join('');
};
