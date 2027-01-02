import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { type ContentDetailsKind } from '../catalogEnums.ts';
import { CATALOG_DETAILS_LABEL_KEY, resolveCatalogDetailsCopy } from '../../catalogDetailsCopy.ts';
import {
  renderFeaturedEpisodeHtml,
  type ContentEpisodeLike,
  type ContentFeaturedEpisode,
} from './contentDetailsFeatured.ts';

export type { ContentDetailsKind, ContentEpisodeLike, ContentFeaturedEpisode };

/** Season selector tab entry rendered by `SbcContentDetails`. */
export interface ContentSeasonLike { id: string; title: string; }

/** Navigation breadcrumb step rendered above the details header. */
export interface ContentBreadcrumb { label: string; path?: string; }

/** Live broadcast program schedule row rendered for `live` detail pages. */
export interface ContentLiveScheduleEntry { timeLabel: string; title: string; }

/** Media item card entry rendered inside a `collection` library details page. */
export interface ContentCollectionItem {
  id: string;
  title: string;
  kind?: string;
  year?: number | string | null;
  rating?: string;
  durationLabel?: string;
  posterUrl?: string;
  backdropUrl?: string;
  [key: string]: unknown;
}

/** Supported content presentation modes for `<sbc-content-details>`; `audio` covers music and audio tracks. */

/** Title synopsis, artwork, breadcrumbs, seasons, live schedule, or collection items rendered by `SbcContentDetails`. */
export interface ContentDetailsItem {
  id?: string;
  title?: string;
  contentKind?: ContentDetailsKind;
  kind?: string;
  libraryId?: string;
  rating?: string;
  year?: number | string | null;
  durationLabel?: string;
  genres?: ReadonlyArray<string>;
  synopsis?: string;
  posterUrl?: string;
  backdropUrl?: string;
  breadcrumbs?: ReadonlyArray<ContentBreadcrumb>;
  seasons?: ReadonlyArray<ContentSeasonLike>;
  activeSeasonId?: string | null;
  episodes?: ReadonlyArray<ContentEpisodeLike>;
  featuredEpisode?: ContentFeaturedEpisode | null;
  liveChannelName?: string;
  liveSchedule?: ReadonlyArray<ContentLiveScheduleEntry>;
  collectionItems?: ReadonlyArray<ContentCollectionItem>;
  inWatchlist?: boolean;
  [key: string]: unknown;
}

export const renderBreadcrumbsHtml = (crumbs: ReadonlyArray<ContentBreadcrumb>): string => {
  if (crumbs.length === 0) return '';
  const parts = crumbs.map((crumb, idx) => {
    const isLast = idx === crumbs.length - 1;
    const node =
      crumb.path && !isLast
        ? `<button type="button" class="crumb-btn" data-crumb-path="${escapeHtml(crumb.path)}">${escapeHtml(crumb.label)}</button>`
        : `<span class="crumb-current" aria-current="page">${escapeHtml(crumb.label)}</span>`;
    return `${idx > 0 ? '<span class="crumb-sep" aria-hidden="true">/</span>' : ''}${node}`;
  });
  return `<nav class="breadcrumbs" aria-label="${escapeHtml(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_BREADCRUMB_ARIA))}">${parts.join('')}</nav>`;
};

export const renderCollectionGridHtml = (items: ReadonlyArray<ContentCollectionItem>): string => {
  if (items.length === 0) return `<p class="empty-note">${escapeHtml(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_COLLECTION_EMPTY))}</p>`;
  return `<div class="collection-grid">${items
    .map((entry) => {
      const art = entry.backdropUrl || entry.posterUrl;
      const thumb = art
        ? `<img class="col-thumb" src="${escapeHtml(art)}" alt="${escapeHtml(entry.title)}" loading="lazy" />`
        : `<div class="col-thumb col-fallback">${escapeHtml(entry.kind || resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_KIND_FALLBACK))}</div>`;
      const meta = [entry.kind, entry.year, entry.durationLabel || entry.rating].filter(Boolean).join(' · ');
      return `<button type="button" class="collection-card" data-collection-item="${escapeHtml(entry.id)}" data-focusable="true">
        ${thumb}
        <span class="col-body"><strong>${escapeHtml(entry.title)}</strong><span class="col-meta">${escapeHtml(meta)}</span></span>
      </button>`;
    })
    .join('')}</div>`;
};

export const renderDetailsBodySections = (
  resolvedKind: ContentDetailsKind,
  item: ContentDetailsItem,
  seasons: ReadonlyArray<ContentSeasonLike>,
  episodes: ReadonlyArray<ContentEpisodeLike>,
  schedule: ReadonlyArray<ContentLiveScheduleEntry>,
  collectionItems: ReadonlyArray<ContentCollectionItem>,
  busyEpisodeId?: string | null,
): string[] => {
  const sections: string[] = [];
  if (resolvedKind === 'collection') sections.push(renderCollectionGridHtml(collectionItems));
  if (item.featuredEpisode) sections.push(renderFeaturedEpisodeHtml(item.featuredEpisode, busyEpisodeId));

  if (resolvedKind === 'live' && schedule.length > 0) {
    sections.push(`<div class="schedule-block"><h3 class="sec-title">${escapeHtml(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_SCHEDULE_TITLE))}</h3><ul class="ep-list">${schedule
      .map((row) => `<li class="sched-row"><span class="ep-num">${escapeHtml(row.timeLabel)}</span><span>${escapeHtml(row.title)}</span></li>`).join('')}</ul></div>`);
  }

  if (seasons.length > 0) {
    sections.push(`<div class="seasons" role="tablist" aria-label="${escapeHtml(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_SEASONS_ARIA))}">${seasons
      .map((s) => `<button type="button" role="tab" aria-selected="${s.id === item.activeSeasonId ? 'true' : 'false'}" class="${s.id === item.activeSeasonId ? 'season-active' : ''}" data-season="${escapeHtml(s.id)}">${escapeHtml(s.title)}</button>`).join('')}</div>`);
  }

  if (episodes.length > 0) {
    const visible = item.activeSeasonId && episodes.some((ep) => ep.seasonId) ? episodes.filter((ep) => ep.seasonId === item.activeSeasonId) : episodes;
    sections.push(`<ul class="ep-list">${visible.map((ep, idx) => {
      const pct = typeof ep.progressPct === 'number' ? ep.progressPct : 0;
      const busy = busyEpisodeId === ep.id;

      const code = `E${String(ep.episodeNumber ?? idx + 1).padStart(2, '0')}`;
      const badge = busy
        ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_LOADING)
        : ep.watched
          ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.DETAILS_WATCHED)
          : ep.durationLabel || '24m';

      return `<li><button type="button" class="ep-btn" data-episode="${escapeHtml(ep.id)}"${busy ? ' aria-disabled="true" aria-busy="true"' : ''}><span class="ep-num">${code}</span><span>${escapeHtml(ep.title)}</span><span class="ep-meta">${escapeHtml(badge)}</span>${pct > 0 ? `<span class="ep-bar"><span class="ep-bar-fill" style="width:${pct}%"></span></span>` : ''}</button></li>`;
    }).join('')}</ul>`);
  }
  return sections;
};
