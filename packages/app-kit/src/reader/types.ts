import type { ReaderFormat, ReaderPageDescriptor, ReadingDirection } from '@openwebclient/data-types/media';
import type { ReadableCatalogItemLike } from '../catalog/types.ts';

/** Chapter entry displayed in the shared reader chapter switcher. */
export interface SharedBookReaderChapterOption {
  readonly id: string;
  readonly title: string;
  readonly chapterNumber?: number;
}

/** Structural book/comic reader state hydrated onto `<sbc-book-reader>`. */
export interface SharedBookReaderState {
  title: string;
  seriesId?: string;
  seriesTitle?: string;
  chapterId?: string;
  chapterTitle?: string;
  chapters?: ReadonlyArray<SharedBookReaderChapterOption>;
  attribution?: string;
  format?: ReaderFormat;
  readingDirection?: ReadingDirection;
  pages: ReadonlyArray<ReaderPageDescriptor>;
  currentPage?: number;
  zoomPct?: number;
  readingMode?: 'single' | 'spread' | 'scroll';
  fitMode?: 'height' | 'width' | 'custom';
  hudVisible?: boolean;
}

/** Minimal `<sbc-book-reader>` element contract consumed by `renderSharedReaderView`. */
export interface SharedBookReaderElementLike {
  bookState: SharedBookReaderState;
  addEventListener(type: string, listener: (ev: Event) => void): void;
}

/** Minimal router contract for reader chapter & back navigation. */
export interface SharedReaderRouterLike {
  navigate(path: string): void;
}

/** Options accepted by `renderSharedComicsHub`. */
export interface SharedComicsHubOptions {
  readonly seriesItems: ReadonlyArray<ReadableCatalogItemLike>;
  readonly activeComicId?: string | undefined;
  readonly detailsPathPrefix?: string | undefined;
  readonly readerPathPrefix?: string | undefined;
}

/** Context accepted by `renderSharedComicsView`. */
export interface SharedComicsViewContext {
  readonly comicPickerEl: { innerHTML: string } | null;
  readonly seriesItems: ReadonlyArray<ReadableCatalogItemLike>;
  readonly activeComicId?: string | undefined;
  readonly detailsPathPrefix?: string | undefined;
  readonly readerPathPrefix?: string | undefined;
}

/** Context accepted by `renderSharedReaderView`. */
export interface SharedReaderViewContext {
  readonly route: string;
  readonly params: Readonly<Record<string, string>>;
  readonly bookReaderEl: SharedBookReaderElementLike | null;
  readonly router: SharedReaderRouterLike;
  readonly items: ReadonlyArray<ReadableCatalogItemLike>;
  readonly activeComicId?: string | undefined;
  readonly fallbackChapterId?: string | undefined;
  readonly detailsPathPrefix?: string | undefined;
  readonly readerPathPrefix?: string | undefined;
  readonly comicsPath?: string | undefined;
}
