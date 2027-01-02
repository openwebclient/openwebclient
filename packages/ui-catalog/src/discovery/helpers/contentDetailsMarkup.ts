import { escapeHtml, sanitizeCssUrl } from '@openwebclient/ui-kit/dom-utils';
import { CATALOG_DETAILS_LABEL_KEY, resolveCatalogDetailsCopy } from '../../catalogDetailsCopy.ts';
import {
  CONTENT_DETAILS_KIND,
  DETAILS_BUSY_ACTION,
  isContentDetailsKind,
  type DetailsBusyAction,
} from '../catalogEnums.ts';
import {
  renderBreadcrumbsHtml,
  renderDetailsBodySections,
  type ContentBreadcrumb,
  type ContentCollectionItem,
  type ContentDetailsItem,
  type ContentDetailsKind,
  type ContentEpisodeLike,
  type ContentFeaturedEpisode,
  type ContentLiveScheduleEntry,
  type ContentSeasonLike,
} from './contentDetailsSections.ts';

export type { ContentBreadcrumb, ContentCollectionItem, ContentDetailsItem, ContentDetailsKind, ContentEpisodeLike, ContentFeaturedEpisode, ContentLiveScheduleEntry, ContentSeasonLike };

/**
 * Resolves the effective details presentation mode.
 * Recognized `contentKind` values take precedence; unrecognized runtime values are ignored and inferred
 * from `collectionItems`, audio metadata, seasons/episodes, and live markers. Defaults to `movie`.
 */
export const resolveContentDetailsKind = (item: ContentDetailsItem): ContentDetailsKind => {
  if (isContentDetailsKind(item.contentKind)) return item.contentKind;
  if (Array.isArray(item.collectionItems)) return CONTENT_DETAILS_KIND.COLLECTION;

  const kindUpper = String(item.kind ?? '').toUpperCase();
  const libraryUpper = String(item.libraryId ?? '').toUpperCase();
  const seasons = Array.isArray(item.seasons) ? item.seasons : [];
  const episodes = Array.isArray(item.episodes) ? item.episodes : [];

  if (kindUpper.includes('AUDIO') || kindUpper.includes('MUSIC') || libraryUpper.includes('MUSIC')) return CONTENT_DETAILS_KIND.AUDIO;
  if (seasons.length > 0 || episodes.length > 0 || kindUpper.includes('SERIES')) return CONTENT_DETAILS_KIND.SERIES;
  if (Boolean(item['isLive']) || kindUpper.includes('LIVE')) return CONTENT_DETAILS_KIND.LIVE;
  return CONTENT_DETAILS_KIND.MOVIE;
};

const resolveBadgeText = (kind: ContentDetailsKind, collectionCount: number): string => {
  switch (kind) {
    case CONTENT_DETAILS_KIND.AUDIO:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_BADGE_AUDIO);
    case CONTENT_DETAILS_KIND.COLLECTION:
      return `${resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_BADGE_COLLECTION_PREFIX)} ${collectionCount} ${resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_BADGE_COLLECTION_SUFFIX)}`;
    case CONTENT_DETAILS_KIND.SERIES:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_BADGE_SERIES);
    case CONTENT_DETAILS_KIND.LIVE:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_BADGE_LIVE);
    case CONTENT_DETAILS_KIND.MOVIE:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_BADGE_MOVIE);
  }
};

const resolvePrimaryCta = (kind: ContentDetailsKind): string => {
  switch (kind) {
    case CONTENT_DETAILS_KIND.AUDIO:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_CTA_AUDIO);
    case CONTENT_DETAILS_KIND.COLLECTION:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_CTA_COLLECTION);
    case CONTENT_DETAILS_KIND.SERIES:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_CTA_SERIES);
    case CONTENT_DETAILS_KIND.LIVE:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_CTA_LIVE);
    case CONTENT_DETAILS_KIND.MOVIE:
      return resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_CTA_MOVIE);
  }
};

/** Busy-state descriptor for action and episode buttons inside `<sbc-content-details>`. */
export type ContentDetailsBusyState = { action?: DetailsBusyAction | null; episodeId?: string | null };

/** Builds the complete Shadow DOM HTML body for `<sbc-content-details>`. */
export const renderContentDetailsHtml = (item: ContentDetailsItem, inWatchlist: boolean, busy?: ContentDetailsBusyState): string => {
  const resolvedKind = resolveContentDetailsKind(item);
  const seasons = Array.isArray(item.seasons) ? item.seasons : [];
  const episodes = Array.isArray(item.episodes) ? item.episodes : [];
  const schedule = Array.isArray(item.liveSchedule) ? item.liveSchedule : [];
  const collectionItems = Array.isArray(item.collectionItems) ? item.collectionItems : [];

  const safeBackdrop = sanitizeCssUrl(item.backdropUrl);
  const backdropStyle = safeBackdrop
    ? `background-image: linear-gradient(120deg, rgba(11, 12, 16, 0.92), rgba(14, 16, 23, 0.82)), url('${safeBackdrop}');`
    : '';

  const badgeText = resolveBadgeText(resolvedKind, collectionItems.length);
  const primaryCta = resolvePrimaryCta(resolvedKind);

  const metaParts =
    resolvedKind === CONTENT_DETAILS_KIND.COLLECTION
      ? [`${collectionItems.length} ${resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_TITLES_AVAILABLE_SUFFIX)}`, ...(item.genres ?? []).slice(0, 3)]
      : resolvedKind === CONTENT_DETAILS_KIND.LIVE
        ? [item.liveChannelName || resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_LIVE_CHANNEL_FALLBACK), 'LIVE', item.rating || resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_RATING_FALLBACK)]
        : [
            item.rating || resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_RATING_FALLBACK), item.year ? String(item.year) : '', item.durationLabel || '',
            seasons.length > 0 ? `${seasons.length} ${resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_SEASONS_SUFFIX)}` : '',
            episodes.length > 0 ? `${episodes.length} ${resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_EPISODES_SUFFIX)}` : '',
          ].filter(Boolean);

  const bodySections = renderDetailsBodySections(resolvedKind, item, seasons, episodes, schedule, collectionItems, busy?.episodeId);
  const ba = busy?.action ?? null;
  const bb = (action: string): string => ba === action ? ' aria-disabled="true" aria-busy="true"' : '';

  const pl = ba === DETAILS_BUSY_ACTION.PLAY ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_LOADING) : primaryCta;
  const wl = ba === DETAILS_BUSY_ACTION.WATCHLIST ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_UPDATING) : inWatchlist ? `✓ ${resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_REMOVE_LIST)}` : `+ ${resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_ADD_LIST)}`;
  const dl = ba === DETAILS_BUSY_ACTION.DOWNLOAD ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_DOWNLOADING) : resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_DOWNLOAD_OFFLINE);

  const actionsHtml = resolvedKind === CONTENT_DETAILS_KIND.COLLECTION
    ? (collectionItems.length > 0 ? `<div class="actions"><button type="button" class="primary" data-action="play"${bb(DETAILS_BUSY_ACTION.PLAY)}>${pl}</button></div>` : '')
    : `<div class="actions"><button type="button" class="primary" data-action="play"${bb(DETAILS_BUSY_ACTION.PLAY)}>${pl}</button><button type="button" data-action="watchlist" aria-pressed="${inWatchlist ? 'true' : 'false'}"${bb(DETAILS_BUSY_ACTION.WATCHLIST)}>${wl}</button>${resolvedKind === CONTENT_DETAILS_KIND.LIVE ? '' : `<button type="button" data-action="download"${bb(DETAILS_BUSY_ACTION.DOWNLOAD)}>${dl}</button>`}</div>`;

  return `
    <div class="panel" data-content-kind="${resolvedKind}">
      ${renderBreadcrumbsHtml(item.breadcrumbs ?? [])}
      <div class="hero-band" style="${backdropStyle}">
        ${item.posterUrl ? `<img class="poster" src="${escapeHtml(item.posterUrl)}" alt="${escapeHtml(item.title || resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_POSTER_ALT_FALLBACK))}" />` : ''}
        <div>
          <span class="kind-badge">${escapeHtml(badgeText)}</span>
          <h2>${escapeHtml(item.title)}</h2>
          <div class="meta">${escapeHtml(metaParts.join(' · '))}</div>
          <p>${escapeHtml(item.synopsis || '')}</p>
          ${actionsHtml}
        </div>
      </div>
      ${bodySections.length > 0 ? `<div class="body">${bodySections.join('')}</div>` : ''}
    </div>
  `;
};
