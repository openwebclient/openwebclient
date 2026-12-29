import type { CatalogItem, MediaChapter } from '@openwebclient/data-types/media';
import type { ComicChapterSpec, ComicSeriesSpec } from './demoComicsData.ts';

/** Maps a chapter spec into a nested `MediaChapter` record. */
export const toChapterMediaEntry = (chapter: ComicChapterSpec): MediaChapter =>
  Object.freeze({
    id: chapter.id,
    title: chapter.title,
    chapterNumber: chapter.chapterNumber,
    readingDirection: chapter.readingDirection,
    format: 'cbz',
    imageUrl: chapter.coverUrl,
    durationLabel: `${chapter.pages.length} pages · ${chapter.readingDirection.toUpperCase()}`,
    pages: chapter.pages,
  });

/** Maps a `ComicSeriesSpec` into a first-class `CatalogItem`. */
export const toSeriesCatalogItem = (series: ComicSeriesSpec): CatalogItem =>
  Object.freeze({
    id: series.id,
    title: series.title,
    kind: 'ComicSeries',
    category: 'comics',
    libraryId: 'comics',
    synopsis: `${series.synopsis} (${series.attribution})`,
    rating: series.rating,
    year: series.year,
    genres: ['Comics & Manga', series.kind === 'MANGA' ? 'Manga (RTL)' : 'Comics (LTR)', series.license],
    durationSec: 0,
    durationLabel: `${series.chapters.length} chapters · ${series.readingDirection.toUpperCase()}`,
    resumeSec: 0,
    isLive: false,
    played: false,
    isFavorite: false,
    communityRating: 4.9,
    skipSegments: [],
    seasons: [{ id: 'ch-all', title: 'Chapters', seasonNumber: 1 }],
    episodes: [],
    tracks: [],
    artist: series.attribution,
    album: null,
    posterUrl: series.coverUrl,
    backdropUrl: series.backdropUrl,
    imageUrl: series.coverUrl,
    readingDirection: series.readingDirection,
    license: series.license,
    attribution: series.attribution,
    format: 'cbz',
    chapters: series.chapters.map(toChapterMediaEntry),
  });

/** Maps a `ComicChapterSpec` into a linked first-class `CatalogItem`. */
export const toChapterCatalogItem = (series: ComicSeriesSpec, chapter: ComicChapterSpec): CatalogItem =>
  Object.freeze({
    id: chapter.id,
    title: chapter.title,
    kind: 'ComicChapter',
    category: 'comics',
    libraryId: 'comics',
    seriesId: series.id,
    parentId: series.id,
    seriesName: series.title,
    chapterNumber: chapter.chapterNumber,
    synopsis: `${chapter.summary} (${series.attribution})`,
    rating: series.rating,
    year: chapter.year,
    genres: ['Comics & Manga', series.kind === 'MANGA' ? 'Manga (RTL)' : 'Comics (LTR)'],
    durationSec: 0,
    durationLabel: `${chapter.pages.length} pages · ${chapter.readingDirection.toUpperCase()}`,
    resumeSec: 0,
    isLive: false,
    played: false,
    isFavorite: false,
    communityRating: 4.9,
    skipSegments: [],
    seasons: [],
    episodes: [],
    tracks: [],
    artist: series.attribution,
    album: series.title,
    posterUrl: chapter.coverUrl,
    backdropUrl: series.backdropUrl,
    imageUrl: chapter.coverUrl,
    readingDirection: chapter.readingDirection,
    license: series.license,
    attribution: series.attribution,
    format: 'cbz',
    pages: [...chapter.pages],
  });
