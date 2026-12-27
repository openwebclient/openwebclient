import { escapeHtml, sanitizeCssUrl } from '@openwebclient/ui-kit/dom-utils';
import {
  renderBreadcrumbsHtml,
  renderDetailsBodySections,
  type ContentBreadcrumb,
  type ContentCollectionItem,
  type ContentDetailsItem,
  type ContentDetailsKind,
  type ContentEpisodeLike,
  type ContentLiveScheduleEntry,
  type ContentSeasonLike,
} from './contentDetailsSections.ts';

export type {
  ContentBreadcrumb,
  ContentCollectionItem,
  ContentDetailsItem,
  ContentDetailsKind,
  ContentEpisodeLike,
  ContentLiveScheduleEntry,
  ContentSeasonLike,
};

/** Resolves the effective details presentation mode when `contentKind` is omitted. */
export function resolveContentDetailsKind(item: ContentDetailsItem): ContentDetailsKind {
  if (item.contentKind) return item.contentKind;
  if (Array.isArray(item.collectionItems)) return 'collection';
  const seasons = Array.isArray(item.seasons) ? item.seasons : [];
  const episodes = Array.isArray(item.episodes) ? item.episodes : [];
  const kindUpper = String(item.kind ?? '').toUpperCase();

  if (seasons.length > 0 || episodes.length > 0 || kindUpper.includes('SERIES')) return 'series';
  if (Boolean(item['isLive']) || kindUpper.includes('LIVE')) return 'live';
  return 'movie';
}

/** Builds the complete Shadow DOM HTML body for `<sbc-content-details>`. */
export function renderContentDetailsHtml(item: ContentDetailsItem, inWatchlist: boolean): string {
  const resolvedKind = resolveContentDetailsKind(item);
  const seasons = Array.isArray(item.seasons) ? item.seasons : [];
  const episodes = Array.isArray(item.episodes) ? item.episodes : [];
  const schedule = Array.isArray(item.liveSchedule) ? item.liveSchedule : [];
  const collectionItems = Array.isArray(item.collectionItems) ? item.collectionItems : [];

  const safeBackdrop = sanitizeCssUrl(item.backdropUrl);
  const backdropStyle = safeBackdrop
    ? `background-image: linear-gradient(120deg, rgba(11, 12, 16, 0.92), rgba(14, 16, 23, 0.82)), url('${safeBackdrop}');`
    : '';

  const badgeText =
    resolvedKind === 'collection' ? `LIBRARY COLLECTION · ${collectionItems.length} TITLES AVAILABLE`
      : resolvedKind === 'series' ? 'SERIES'
        : resolvedKind === 'live' ? 'LIVE BROADCAST' : 'FEATURE FILM';

  const primaryCta =
    resolvedKind === 'collection' ? 'Play Featured Title'
      : resolvedKind === 'series' ? 'Play S1:E1'
        : resolvedKind === 'live' ? 'Watch Live Broadcast' : 'Play Movie';

  const metaParts =
    resolvedKind === 'collection'
      ? [`${collectionItems.length} Titles Available`, ...(item.genres ?? []).slice(0, 3)]
      : resolvedKind === 'live'
        ? [item.liveChannelName || '24/7 Live Channel', 'LIVE', item.rating || 'NR']
        : [
            item.rating || 'NR', item.year ? String(item.year) : '', item.durationLabel || '',
            seasons.length > 0 ? `${seasons.length} season(s)` : '',
            episodes.length > 0 ? `${episodes.length} episodes` : '',
          ].filter(Boolean);

  const bodySections = renderDetailsBodySections(resolvedKind, item, seasons, episodes, schedule, collectionItems);
  const actionsHtml =
    resolvedKind === 'collection'
      ? (collectionItems.length > 0 ? `<div class="actions"><button type="button" class="primary" data-action="play">${primaryCta}</button></div>` : '')
      : `<div class="actions">
          <button type="button" class="primary" data-action="play">${primaryCta}</button>
          <button type="button" data-action="watchlist" aria-pressed="${inWatchlist ? 'true' : 'false'}">${inWatchlist ? '✓ Remove from List' : '+ Add to List'}</button>
          ${resolvedKind === 'live' ? '' : '<button type="button" data-action="download">Download Offline</button>'}
        </div>`;

  return `
    <div class="panel" data-content-kind="${resolvedKind}">
      ${renderBreadcrumbsHtml(item.breadcrumbs ?? [])}
      <div class="hero-band" style="${backdropStyle}">
        ${item.posterUrl ? `<img class="poster" src="${escapeHtml(item.posterUrl)}" alt="${escapeHtml(item.title || 'Poster')}" />` : ''}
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
}
