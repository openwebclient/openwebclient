import { READER_DEFAULTS } from '../reader/readerDefaults.ts';
import {
  resolveChaptersForSeries,
  resolveSeriesForItem,
  type ReadableCatalogItemLike,
} from './resolveReadableItem.ts';
import type { CatalogItemDetailsPayload } from './types.ts';

/** Maps a `ComicSeries`, `ComicChapter`, or `Book` item into a `<sbc-content-details>` payload. */
export const buildReadableSeriesDetails = (
  item: ReadableCatalogItemLike,
  allItems: ReadonlyArray<ReadableCatalogItemLike>,
  inWatchlist: boolean,
): CatalogItemDetailsPayload => {
  const series = resolveSeriesForItem(allItems, item.id) ?? item;
  const isChapterTarget = Boolean(item.seriesId || item.parentId) && series.id !== item.id;
  const chapters = resolveChaptersForSeries(allItems, series);
  const firstChapter = isChapterTarget ? item : (chapters[0] ?? item);

  const breadcrumbs: Array<{ readonly label: string; readonly path?: string }> = [
    { label: 'Home', path: '/' },
    { label: 'Comics & Manga', path: '/comics' },
  ];
  if (isChapterTarget) breadcrumbs.push({ label: series.title, path: `${READER_DEFAULTS.detailsPathPrefix}${series.id}` });
  breadcrumbs.push({ label: item.title });

  const attributionLine = item.attribution ?? series.attribution;
  const synopsisParts = [item.synopsis ?? series.synopsis ?? ''];
  if (attributionLine && !synopsisParts[0]?.includes(attributionLine)) {
    synopsisParts.push(`Attribution: ${attributionLine}`);
  }

  const posterUrl = item.posterUrl ?? series.posterUrl;
  const backdropUrl = item.backdropUrl ?? series.backdropUrl;

  return {
    id: item.id,
    title: item.title,
    kind: item.kind ?? 'ComicSeries',
    contentKind: 'series',
    ...(item.rating !== undefined ? { rating: item.rating } : {}),
    ...(item.year !== undefined ? { year: item.year } : {}),
    durationLabel: isChapterTarget
      ? `${item.pages?.length ?? 0} pages · ${(item.readingDirection ?? READER_DEFAULTS.readingDirection).toUpperCase()}`
      : `${chapters.length} chapters · ${(series.readingDirection ?? READER_DEFAULTS.readingDirection).toUpperCase()}`,
    synopsis: synopsisParts.filter(Boolean).join(' · '),
    ...(posterUrl !== undefined ? { posterUrl } : {}),
    ...(backdropUrl !== undefined ? { backdropUrl } : {}),
    inWatchlist,
    breadcrumbs,
    seasons: [{ id: 'chapters', title: isChapterTarget ? 'Series Chapters' : 'Chapters' }],
    activeSeasonId: 'chapters',
    episodes: chapters.map((ch) => ({
      id: ch.id,
      seasonId: 'chapters',
      title: ch.title,
      durationLabel: `${ch.pages?.length ?? 0} pages · ${(ch.readingDirection ?? READER_DEFAULTS.readingDirection).toUpperCase()}`,
    })),
    readChapterId: firstChapter.id,
    ...(isChapterTarget ? { parentSeriesId: series.id, parentSeriesTitle: series.title } : {}),
  };
};
