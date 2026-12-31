import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Closed-world audio filter options for `<sbc-catalog-filter-bar>`. */
export const CATALOG_AUDIO_FILTER = Object.freeze({ ALL: 'all', SUB: 'sub', DUB: 'dub' } as const);
export type CatalogAudioFilter = (typeof CATALOG_AUDIO_FILTER)[keyof typeof CATALOG_AUDIO_FILTER];
export const CATALOG_AUDIO_FILTERS: readonly CatalogAudioFilter[] = freezeEnumValues(CATALOG_AUDIO_FILTER);
export const isCatalogAudioFilter = createEnumGuard(CATALOG_AUDIO_FILTERS);

/** Closed-world media type filter options for `<sbc-catalog-filter-bar>`. */
export const CATALOG_MEDIA_TYPE_FILTER = Object.freeze({
  ALL: 'all',
  SERIES: 'series',
  MOVIE: 'movie',
  MUSIC: 'music',
} as const);
export type CatalogMediaTypeFilter = (typeof CATALOG_MEDIA_TYPE_FILTER)[keyof typeof CATALOG_MEDIA_TYPE_FILTER];
export const CATALOG_MEDIA_TYPE_FILTERS: readonly CatalogMediaTypeFilter[] = freezeEnumValues(CATALOG_MEDIA_TYPE_FILTER);
export const isCatalogMediaTypeFilter = createEnumGuard(CATALOG_MEDIA_TYPE_FILTERS);

/** Closed-world release season filter options for `<sbc-catalog-filter-bar>`. */
export const CATALOG_SEASON_FILTER = Object.freeze({
  ALL: 'all',
  WINTER: 'winter',
  SPRING: 'spring',
  SUMMER: 'summer',
  FALL: 'fall',
} as const);
export type CatalogSeasonFilter = (typeof CATALOG_SEASON_FILTER)[keyof typeof CATALOG_SEASON_FILTER];
export const CATALOG_SEASON_FILTERS: readonly CatalogSeasonFilter[] = freezeEnumValues(CATALOG_SEASON_FILTER);
export const isCatalogSeasonFilter = createEnumGuard(CATALOG_SEASON_FILTERS);

/** Closed-world sort orders for `<sbc-catalog-filter-bar>`. */
export const CATALOG_SORT_ORDER = Object.freeze({
  POPULAR: 'popular',
  NEWEST: 'newest',
  ALPHABETICAL: 'alphabetical',
} as const);
export type CatalogSortOrder = (typeof CATALOG_SORT_ORDER)[keyof typeof CATALOG_SORT_ORDER];
export const CATALOG_SORT_ORDERS: readonly CatalogSortOrder[] = freezeEnumValues(CATALOG_SORT_ORDER);
export const isCatalogSortOrder = createEnumGuard(CATALOG_SORT_ORDERS);

/** Supported content presentation modes for `<sbc-content-details>`. */
export const CONTENT_DETAILS_KIND = Object.freeze({
  MOVIE: 'movie',
  SERIES: 'series',
  LIVE: 'live',
  COLLECTION: 'collection',
  AUDIO: 'audio',
} as const);
export type ContentDetailsKind = (typeof CONTENT_DETAILS_KIND)[keyof typeof CONTENT_DETAILS_KIND];
export const CONTENT_DETAILS_KINDS: readonly ContentDetailsKind[] = freezeEnumValues(CONTENT_DETAILS_KIND);
export const isContentDetailsKind = createEnumGuard(CONTENT_DETAILS_KINDS);

/** Busy-state action kinds for `<sbc-hero>`. */
export const HERO_BUSY_ACTION = Object.freeze({ PLAY: 'play', WATCHLIST: 'watchlist' } as const);
export type HeroBusyAction = (typeof HERO_BUSY_ACTION)[keyof typeof HERO_BUSY_ACTION];
export const HERO_BUSY_ACTIONS: readonly HeroBusyAction[] = freezeEnumValues(HERO_BUSY_ACTION);
export const isHeroBusyAction = createEnumGuard(HERO_BUSY_ACTIONS);

/** Busy-state action kinds for `<sbc-content-details>`. */
export const DETAILS_BUSY_ACTION = Object.freeze({
  PLAY: 'play',
  WATCHLIST: 'watchlist',
  DOWNLOAD: 'download',
} as const);
export type DetailsBusyAction = (typeof DETAILS_BUSY_ACTION)[keyof typeof DETAILS_BUSY_ACTION];
export const DETAILS_BUSY_ACTIONS: readonly DetailsBusyAction[] = freezeEnumValues(DETAILS_BUSY_ACTION);
export const isDetailsBusyAction = createEnumGuard(DETAILS_BUSY_ACTIONS);

/** Closed-world tabs for `<sbc-music-hub>`. */
export const MUSIC_HUB_TAB = Object.freeze({ TRACKS: 'tracks', LYRICS: 'lyrics', CHAPTERS: 'chapters' } as const);
export type MusicHubTab = (typeof MUSIC_HUB_TAB)[keyof typeof MUSIC_HUB_TAB];
export const MUSIC_HUB_TABS: readonly MusicHubTab[] = freezeEnumValues(MUSIC_HUB_TAB);
export const isMusicHubTab = createEnumGuard(MUSIC_HUB_TABS);

/** Canonical custom events emitted by `@openwebclient/ui-catalog` components. */
export const CATALOG_EVENT = Object.freeze({
  FILTER: 'sbc-catalog-filter',
  HERO_ACTION: 'sbc-hero-action',
  SELECT_ITEM: 'sbc-select-item',
  NAVIGATE: 'sbc-navigate',
  DETAILS_ACTION: 'sbc-details-action',
  SELECT_SEASON: 'sbc-select-season',
  SELECT_EPISODE: 'sbc-select-episode',
  MUSIC_ACTION: 'sbc-music-action',
  CALENDAR_ACTION: 'sbc-calendar-action',
  SEARCH: 'sbc-search',
  SDUI_RENDERED: 'sbc-sdui-rendered',
  SDUI_ACTION: 'sbc-sdui-action',
  CUSTOM_LIST_ACTION: 'sbc-custom-list-action',
  COMMUNITY_ACTION: 'sbc-community-action',
  DOWNLOAD_ACTION: 'sbc-download-action',
  TRAILER_PREVIEW: 'sbc-trailer-preview',
} as const);

/** Observed attributes for `<sbc-hero>`. */
export const HERO_OBSERVED_ATTR = Object.freeze({
  PREVIEW_URL: 'preview-url',
  FULL_BLEED: 'full-bleed',
} as const);
