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
