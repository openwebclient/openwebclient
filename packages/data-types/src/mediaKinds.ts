import { createEnumGuard, freezeEnumValues } from './enumGuard.ts';

/** Canonical media item kind literals across catalog, reader, and player domains. */
export const MEDIA_ITEM_KINDS = /*#__PURE__*/ Object.freeze({
  MOVIE: 'MOVIE',
  SERIES: 'SERIES',
  EPISODE: 'EPISODE',
  ANIME: 'ANIME',
  DOCUMENTARY: 'DOCUMENTARY',
  LIVE: 'LIVE',
  CHANNEL: 'CHANNEL',
  AUDIO: 'AUDIO',
  MUSIC: 'MUSIC',
  BOXING: 'BOXING',
  COMBAT: 'COMBAT',
  FEATURE: 'FEATURE',
  COMIC: 'COMIC',
  MANGA: 'MANGA',
  COMIC_SERIES: 'ComicSeries',
  COMIC_CHAPTER: 'ComicChapter',
  BOOK: 'BOOK',
  PHOTO: 'PHOTO',
} as const);

/** Union of canonical media item kind literals. */
export type MediaItemKind = (typeof MEDIA_ITEM_KINDS)[keyof typeof MEDIA_ITEM_KINDS];

/** Ordered canonical media item kind values. */
export const MEDIA_ITEM_KIND_VALUES: readonly MediaItemKind[] = freezeEnumValues(MEDIA_ITEM_KINDS);

/** Runtime type guard verifying whether a value is a canonical `MediaItemKind`. */
export const isMediaItemKind = createEnumGuard(MEDIA_ITEM_KIND_VALUES);
