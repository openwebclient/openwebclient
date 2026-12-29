import type { CatalogItem, ReaderPageDescriptor } from '@openwebclient/data-types/media';
import { toChapterCatalogItem, toSeriesCatalogItem } from './seed/comicCatalogMappers.ts';
import {
  REAL_COMIC_SERIES_SPECS,
  type ComicChapterSpec,
  type ComicSeriesSpec,
} from './seed/demoComicsData.ts';

/** Single illustrated comic/manga page compatible with `<sbc-book-reader>`. */
export interface OpenComicPage extends ReaderPageDescriptor {
  readonly index: number;
  readonly chapterTitle: string;
  readonly imageUrl: string;
  readonly text: string;
}

/** Public-domain / open-source Comic or Manga issue entry rendered inside `<sbc-book-reader>`. */
export interface OpenComicVolume {
  readonly id: string;
  readonly seriesId: string;
  readonly seriesName: string;
  readonly title: string;
  readonly chapterNumber: number;
  readonly kind: 'MANGA' | 'COMIC';
  readonly readingDirection: 'rtl' | 'ltr';
  readonly format: 'cbz';
  readonly license: string;
  readonly attribution: string;
  readonly imageUrl: string;
  readonly summary: string;
  readonly pages: ReadonlyArray<OpenComicPage>;
}

const toVolume = (series: ComicSeriesSpec, chapter: ComicChapterSpec): OpenComicVolume =>
  Object.freeze({
    id: chapter.id,
    seriesId: series.id,
    seriesName: series.title,
    title: `${series.title} — ${chapter.title}`,
    chapterNumber: chapter.chapterNumber,
    kind: series.kind,
    readingDirection: chapter.readingDirection,
    format: 'cbz',
    license: series.license,
    attribution: series.attribution,
    imageUrl: chapter.coverUrl,
    summary: chapter.summary,
    pages: Object.freeze(
      chapter.pages.map((p, idx) =>
        Object.freeze({
          index: p.index ?? idx,
          chapterTitle: p.chapterTitle ?? `${chapter.title} · Page ${idx + 1}`,
          imageUrl: p.imageUrl ?? chapter.coverUrl,
          text: p.text ?? `${chapter.title} — Page ${idx + 1}`,
        }),
      ),
    ),
  });

/** Open-source & public-domain Comic/Manga chapters with verified real image URLs. */
export const OPEN_COMICS_AND_MANGA_LIBRARY: ReadonlyArray<OpenComicVolume> = Object.freeze(
  REAL_COMIC_SERIES_SPECS.flatMap((series) => series.chapters.map((ch) => toVolume(series, ch))),
);

/** First-class `CatalogItem` entries for every Comic & Manga series. */
export const COMIC_SERIES_ITEMS: ReadonlyArray<CatalogItem> = Object.freeze(
  REAL_COMIC_SERIES_SPECS.map(toSeriesCatalogItem),
);

/** First-class `CatalogItem` entries for every Comic & Manga chapter/issue. */
export const COMIC_CHAPTER_ITEMS: ReadonlyArray<CatalogItem> = Object.freeze(
  REAL_COMIC_SERIES_SPECS.flatMap((series) =>
    series.chapters.map((ch) => toChapterCatalogItem(series, ch)),
  ),
);

/** Combined first-class series + chapter `CatalogItem`s for Comics & Manga. */
export const COMIC_CATALOG_ITEMS: ReadonlyArray<CatalogItem> = Object.freeze([
  ...COMIC_SERIES_ITEMS,
  ...COMIC_CHAPTER_ITEMS,
]);
