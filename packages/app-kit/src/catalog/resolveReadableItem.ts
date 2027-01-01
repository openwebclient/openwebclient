import type { MediaChapter } from '@openwebclient/data-types/media';
import { READER_DEFAULTS } from '../reader/readerDefaults.ts';
import type { ReadableCatalogItemLike } from './types.ts';

export type { ReadableCatalogItemLike } from './types.ts';

const READABLE_KINDS = new Set([
  'COMICSERIES',
  'COMICCHAPTER',
  'BOOK',
  'BOOKSERIES',
  'BOOKCHAPTER',
  'COMIC',
  'MANGA',
  'EPUB',
  'CBZ',
]);

/** Returns `true` when `kind` represents a readable comic, manga, or book item. */
export const isReadableCatalogKind = (kind: string | undefined): boolean =>
  Boolean(kind && READABLE_KINDS.has(kind.trim().toUpperCase()));

const sortChapters = <T extends { readonly chapterNumber?: number | undefined }>(list: ReadonlyArray<T>): T[] =>
  [...list].sort((a, b) => (a.chapterNumber ?? 0) - (b.chapterNumber ?? 0));

const isResolvedReadableItem = <TItem extends ReadableCatalogItemLike>(
  val: unknown,
): val is TItem =>
  typeof val === 'object' && val !== null &&
  'id' in val && typeof val.id === 'string' && 'title' in val && typeof val.title === 'string' &&
  'kind' in val && typeof val.kind === 'string' && 'pages' in val && Array.isArray(val.pages);

const toResolvedChapter = <TItem extends ReadableCatalogItemLike>(
  chapter: MediaChapter | TItem,
  series?: TItem | null,
): TItem => {
  const readingDirection = chapter.readingDirection ?? series?.readingDirection ?? READER_DEFAULTS.readingDirection;
  const format = chapter.format ?? series?.format ?? READER_DEFAULTS.format;
  const seriesId = ('seriesId' in chapter ? chapter.seriesId : undefined) ?? series?.id;
  const seriesName = ('seriesName' in chapter ? chapter.seriesName : undefined) ?? series?.title;

  const rawPoster = 'posterUrl' in chapter ? chapter.posterUrl : undefined;
  const imageUrl = chapter.imageUrl ?? rawPoster ?? series?.imageUrl ?? series?.posterUrl;
  const pages = Array.isArray(chapter.pages) ? chapter.pages : [];
  const kind = ('kind' in chapter && typeof chapter.kind === 'string' && chapter.kind) ? chapter.kind : 'ComicChapter';

  const merged: Record<string, unknown> = {};
  Object.assign(merged, series ?? {}, chapter, {
    id: chapter.id,
    title: chapter.title,
    kind,
    readingDirection,
    format,
    pages,
  });

  if (seriesId) {
    merged['seriesId'] = seriesId;
    merged['parentId'] = seriesId;
  }
  if (seriesName) merged['seriesName'] = seriesName;
  if (imageUrl) {
    merged['imageUrl'] = imageUrl;
    merged['posterUrl'] = imageUrl;
  }

  if (!isResolvedReadableItem<TItem>(merged)) throw new Error();
  return merged;
};

/** Resolves the parent series `CatalogItem` for a series ID or linked chapter ID. */
export const resolveSeriesForItem = <TItem extends ReadableCatalogItemLike>(
  items: ReadonlyArray<TItem>,
  id: string,
): TItem | null => {
  if (!id) return null;

  const direct = items.find((item) => item.id === id);
  if (direct) {
    const parentId = direct.seriesId ?? direct.parentId;
    if (parentId) return items.find((item) => item.id === parentId) ?? direct;
    if (Array.isArray(direct.chapters) && direct.chapters.length > 0) return direct;
  }

  for (const item of items) {
    if (Array.isArray(item.chapters) && item.chapters.some((ch) => ch.id === id)) return item;
  }

  return direct ?? null;
};

/** Returns all chapters belonging to `series`, ordered by `chapterNumber`. */
export const resolveChaptersForSeries = <TItem extends ReadableCatalogItemLike>(
  items: ReadonlyArray<TItem>,
  series: TItem,
): TItem[] => {
  const linked = items.filter(
    (entry) => entry.id !== series.id && (entry.seriesId === series.id || entry.parentId === series.id),
  );
  if (linked.length > 0) return sortChapters(linked.map((ch) => toResolvedChapter(ch, series)));
  if (Array.isArray(series.chapters) && series.chapters.length > 0) {
    return sortChapters(series.chapters.map((ch) => toResolvedChapter(ch, series)));
  }

  return Array.isArray(series.pages) && series.pages.length > 0 ? [toResolvedChapter(series, null)] : [];
};

/** Resolves a comic/manga chapter or book item by `id` (or falls back to a series' first chapter). */
export const resolveReadableCatalogItem = <TItem extends ReadableCatalogItemLike>(
  items: ReadonlyArray<TItem>,
  id: string,
): TItem | null => {
  if (!id) return null;

  const direct = items.find((entry) => entry.id === id);
  if (direct) {
    const parentId = direct.seriesId ?? direct.parentId;
    const parent = parentId ? items.find((entry) => entry.id === parentId) ?? null : null;
    if (Array.isArray(direct.pages) && direct.pages.length > 0) return toResolvedChapter(direct, parent);

    const chapters = resolveChaptersForSeries(items, direct);
    if (chapters[0]) return chapters[0];
  }

  for (const series of items) {
    const nested = series.chapters?.find((ch) => ch.id === id);
    if (nested) return toResolvedChapter(nested, series);
  }

  return null;
};

/** Resolves the previous or next chapter within the same series for chapter navigation. */
export const resolveAdjacentChapter = <TItem extends ReadableCatalogItemLike>(
  items: ReadonlyArray<TItem>,
  currentId: string,
  direction: 'prev' | 'next',
): TItem | null => {
  if (!currentId) return null;

  const series = resolveSeriesForItem(items, currentId);
  if (!series) return null;

  const chapters = resolveChaptersForSeries(items, series);
  const idx = chapters.findIndex((ch) => ch.id === currentId);
  if (idx < 0) return null;

  return chapters[direction === 'next' ? idx + 1 : idx - 1] ?? null;
};
