import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';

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

/** Viewport fit mode for the reader stage. */
export type BookReaderFitMode = 'height' | 'width' | 'custom';

/** Decoded book or comic page list, active page index, direction, zoom, and layout mode. */
export interface BookReaderState {
  title: string;
  seriesId?: string;
  seriesTitle?: string;
  chapterId?: string;
  chapterTitle?: string;
  chapters?: ReadonlyArray<BookReaderChapterOption>;
  attribution?: string;
  format?: 'epub' | 'pdf' | 'cbz' | 'cbr';
  readingDirection?: 'ltr' | 'rtl';
  pages: ReadonlyArray<BookReaderPage>;
  currentPage?: number;
  zoomPct?: number;
  readingMode?: 'single' | 'spread' | 'scroll';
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
  const step = readingMode === 'spread' ? 2 : 1;
  const maxPage = Math.max(0, totalPages - 1);
  return Math.max(0, Math.min(maxPage, currentPage + deltaPages * step));
};

/** Resolves a click on the left or right stage turn zone into a clamped next page index. */
export const resolveZoneStepPage = (
  zone: 'left' | 'right',
  state: BookReaderState,
): number => {
  const total = Math.max(1, state.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, state.currentPage ?? 0));
  const isRtl = state.readingDirection === 'rtl';
  const delta = zone === 'left' ? (isRtl ? 1 : -1) : (isRtl ? -1 : 1);
  return computeReaderStep(pageIdx, total, delta, state.readingMode);
};

/** Maps a keyboard or Smart TV LRUD key on the reading stage into a page/zoom command. */
export const resolveStageKeyCommand = (key: string, state: BookReaderState): ReaderStageCommand => {
  const total = Math.max(1, state.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, state.currentPage ?? 0));
  const zoom = Math.max(50, Math.min(250, state.zoomPct ?? 100));
  const isRtl = state.readingDirection === 'rtl';

  if (key === 'ArrowRight') return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, isRtl ? -1 : 1, state.readingMode) };
  if (key === 'ArrowLeft') return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, isRtl ? 1 : -1, state.readingMode) };
  if (key === 'Enter' || key === ' ' || key === 'PageDown') return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, 1, state.readingMode) };
  if (key === 'PageUp') return { kind: 'page', nextPage: computeReaderStep(pageIdx, total, -1, state.readingMode) };
  if (key === 'Home') return { kind: 'page', nextPage: 0 };
  if (key === 'End') return { kind: 'page', nextPage: total - 1 };

  if (key === '+' || key === '=') return { kind: 'zoom', zoomPct: Math.min(250, zoom + 15) };
  if (key === '-' || key === '_') return { kind: 'zoom', zoomPct: Math.max(50, zoom - 15) };
  return null;
};

/** Renders single-page or side-by-side two-page spread markup respecting RTL manga page order. */
export const renderReaderPagesHtml = (
  pages: ReadonlyArray<BookReaderPage>,
  pageIdx: number,
  readingMode: BookReaderState['readingMode'],
  readingDirection: 'ltr' | 'rtl',
): string => {
  const first = pages[pageIdx];
  const second = readingMode === 'spread' ? pages[pageIdx + 1] : undefined;
  const visible = second ? (readingDirection === 'rtl' ? [second, first] : [first, second]) : [first];

  return visible
    .filter((entry): entry is BookReaderPage => Boolean(entry))
    .map((entry, idx) => {
      const displayNum = (entry.index ?? pageIdx + idx) + 1;
      const media = entry.imageUrl
        ? `<img src="${escapeHtml(entry.imageUrl)}" alt="Page ${displayNum}" class="sheet-img" decoding="async" />`
        : `<div class="sheet-text" aria-label="Page ${displayNum}"><p>${escapeHtml(entry.text || 'No pages loaded.')}</p></div>`;
      return `<div class="sheet" data-page="${displayNum}">${media}</div>`;
    })
    .join('');
};
