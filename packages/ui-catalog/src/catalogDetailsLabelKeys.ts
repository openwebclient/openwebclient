import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Typed i18n label keys for `@openwebclient/ui-catalog` carousel, hero & content-details components. */
export const CATALOG_DETAILS_LABEL_KEY = /*#__PURE__*/ Object.freeze({
  CAROUSEL_TITLE_FALLBACK: 'catalog.carousel.titleFallback',
  CAROUSEL_TITLE_SINGULAR: 'catalog.carousel.titleSingular',
  CAROUSEL_TITLE_PLURAL: 'catalog.carousel.titlePlural',
  CAROUSEL_SCROLL_PREFIX: 'catalog.carousel.scrollPrefix',
  CAROUSEL_SCROLL_LEFT: 'catalog.carousel.scrollLeft',
  CAROUSEL_SCROLL_RIGHT: 'catalog.carousel.scrollRight',
  CAROUSEL_KIND_FALLBACK: 'catalog.carousel.kindFallback',
  CAROUSEL_RATING_FALLBACK: 'catalog.carousel.ratingFallback',
  HERO_KIND_FALLBACK: 'catalog.hero.kindFallback',
  HERO_LOADING: 'catalog.hero.loading',
  HERO_UPDATING: 'catalog.hero.updating',
  HERO_REMOVE_LIST: 'catalog.hero.removeList',
  HERO_ADD_LIST: 'catalog.hero.addList',
  HERO_MORE_INFO: 'catalog.hero.moreInfo',
  HERO_UNMUTE_ARIA: 'catalog.hero.unmuteAria',
  HERO_MUTE_ARIA: 'catalog.hero.muteAria',
  HERO_MUTED: 'catalog.hero.muted',
  HERO_SOUND: 'catalog.hero.sound',
  HERO_STOP_PREVIEW: 'catalog.hero.stopPreview',
  HERO_PREVIEW: 'catalog.hero.preview',
  DETAILS_BADGE_AUDIO: 'catalog.details.badgeAudio',
  DETAILS_BADGE_COLLECTION_PREFIX: 'catalog.details.badgeCollectionPrefix',
  DETAILS_BADGE_COLLECTION_SUFFIX: 'catalog.details.badgeCollectionSuffix',
  DETAILS_BADGE_SERIES: 'catalog.details.badgeSeries',
  DETAILS_BADGE_LIVE: 'catalog.details.badgeLive',
  DETAILS_BADGE_MOVIE: 'catalog.details.badgeMovie',
  DETAILS_CTA_AUDIO: 'catalog.details.ctaAudio',
  DETAILS_CTA_COLLECTION: 'catalog.details.ctaCollection',
  DETAILS_CTA_SERIES: 'catalog.details.ctaSeries',
  DETAILS_CTA_LIVE: 'catalog.details.ctaLive',
  DETAILS_CTA_MOVIE: 'catalog.details.ctaMovie',
  DETAILS_TITLES_AVAILABLE_SUFFIX: 'catalog.details.titlesAvailableSuffix',
  DETAILS_LIVE_CHANNEL_FALLBACK: 'catalog.details.liveChannelFallback',
  DETAILS_SEASONS_SUFFIX: 'catalog.details.seasonsSuffix',
  DETAILS_EPISODES_SUFFIX: 'catalog.details.episodesSuffix',
  DETAILS_DOWNLOADING: 'catalog.details.downloading',
  DETAILS_DOWNLOAD_OFFLINE: 'catalog.details.downloadOffline',
  DETAILS_POSTER_ALT_FALLBACK: 'catalog.details.posterAltFallback',
  DETAILS_BREADCRUMB_ARIA: 'catalog.details.breadcrumbAria',
  DETAILS_COLLECTION_EMPTY: 'catalog.details.collectionEmpty',
  DETAILS_SCHEDULE_TITLE: 'catalog.details.scheduleTitle',
  DETAILS_SEASONS_ARIA: 'catalog.details.seasonsAria',
  DETAILS_WATCHED: 'catalog.details.watched',
  DETAILS_CONTINUE_WATCHING: 'catalog.details.continueWatching',
  DETAILS_NEXT_UP: 'catalog.details.nextUp',
  DETAILS_RESUME_EPISODE: 'catalog.details.resumeEpisode',
  DETAILS_PLAY_NEXT_EPISODE: 'catalog.details.playNextEpisode',
} as const);

export type CatalogDetailsLabelKey = (typeof CATALOG_DETAILS_LABEL_KEY)[keyof typeof CATALOG_DETAILS_LABEL_KEY];
export const CATALOG_DETAILS_LABEL_KEYS: readonly CatalogDetailsLabelKey[] = freezeEnumValues(CATALOG_DETAILS_LABEL_KEY);
export const isCatalogDetailsLabelKey = createEnumGuard(CATALOG_DETAILS_LABEL_KEYS);

/** Optional translator callback for `@openwebclient/ui-catalog` details copy catalogs. */
export type CatalogDetailsCopyTranslator = (key: CatalogDetailsLabelKey) => string | undefined;
