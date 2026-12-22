import type { MediaEpisode } from '@openwebclient/backend-contract/types';
import { escapeHtml, sanitizeCssUrl } from '@openwebclient/ui-kit/dom-utils';

/** Season selector tab entry rendered by `SbcContentDetails`. */
export interface ContentSeasonLike {
  id: string;
  title: string;
}

/** Episode entry with optional anime episode number, watched state, and resume progress. */
export interface ContentEpisodeLike extends MediaEpisode {
  episodeNumber?: number;
  watched?: boolean;
  progressPct?: number;
}

/** Navigation breadcrumb step rendered above the details header. */
export interface ContentBreadcrumb {
  label: string;
  path?: string;
}

/** Live broadcast program schedule row rendered for `live` detail pages. */
export interface ContentLiveScheduleEntry {
  timeLabel: string;
  title: string;
}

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

/** Supported content presentation modes for `<sbc-content-details>`. */
export type ContentDetailsKind = 'movie' | 'series' | 'live' | 'collection';

/** Title synopsis, artwork, breadcrumbs, seasons, live schedule, or collection items rendered by `SbcContentDetails`. */
export interface ContentDetailsItem {
  id?: string;
  title?: string;
  contentKind?: ContentDetailsKind;
  kind?: string;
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
  liveChannelName?: string;
  liveSchedule?: ReadonlyArray<ContentLiveScheduleEntry>;
  collectionItems?: ReadonlyArray<ContentCollectionItem>;
  inWatchlist?: boolean;
  [key: string]: unknown;
}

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

function renderBreadcrumbsHtml(crumbs: ReadonlyArray<ContentBreadcrumb>): string {
  if (crumbs.length === 0) return '';

  const parts = crumbs.map((crumb, idx) => {
    const isLast = idx === crumbs.length - 1;
    const node =
      crumb.path && !isLast
        ? `<button type="button" class="crumb-btn" data-crumb-path="${escapeHtml(crumb.path)}">${escapeHtml(crumb.label)}</button>`
        : `<span class="crumb-current" aria-current="page">${escapeHtml(crumb.label)}</span>`;

    return `${idx > 0 ? '<span class="crumb-sep" aria-hidden="true">/</span>' : ''}${node}`;
  });

  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${parts.join('')}</nav>`;
}

function renderCollectionGridHtml(items: ReadonlyArray<ContentCollectionItem>): string {
  if (items.length === 0) return '<p class="empty-note">No titles available in this collection yet.</p>';

  return `<div class="collection-grid">${items
    .map((entry) => {
      const art = entry.backdropUrl || entry.posterUrl;
      const thumb = art
        ? `<img class="col-thumb" src="${escapeHtml(art)}" alt="${escapeHtml(entry.title)}" loading="lazy" />`
        : `<div class="col-thumb col-fallback">${escapeHtml(entry.kind || 'MEDIA')}</div>`;
      const meta = [entry.kind, entry.year, entry.durationLabel || entry.rating].filter(Boolean).join(' · ');

      return `<button type="button" class="collection-card" data-collection-item="${escapeHtml(entry.id)}" data-focusable="true">
        ${thumb}
        <span class="col-body"><strong>${escapeHtml(entry.title)}</strong><span class="col-meta">${escapeHtml(meta)}</span></span>
      </button>`;
    })
    .join('')}</div>`;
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
    resolvedKind === 'collection'
      ? `LIBRARY COLLECTION · ${collectionItems.length} TITLES AVAILABLE`
      : resolvedKind === 'series'
        ? 'SERIES'
        : resolvedKind === 'live'
          ? 'LIVE BROADCAST'
          : 'FEATURE FILM';

  const primaryCta =
    resolvedKind === 'collection'
      ? 'Play Featured Title'
      : resolvedKind === 'series'
        ? 'Play S1:E1'
        : resolvedKind === 'live'
          ? 'Watch Live Broadcast'
          : 'Play Movie';

  const metaParts =
    resolvedKind === 'collection'
      ? [`${collectionItems.length} Titles Available`, ...(item.genres ?? []).slice(0, 3)]
      : resolvedKind === 'live'
        ? [item.liveChannelName || '24/7 Live Channel', 'LIVE', item.rating || 'NR']
        : [
            item.rating || 'NR',
            item.year ? String(item.year) : '',
            item.durationLabel || '',
            seasons.length > 0 ? `${seasons.length} season(s)` : '',
            episodes.length > 0 ? `${episodes.length} episodes` : '',
          ].filter(Boolean);

  const bodySections: string[] = [];

  if (resolvedKind === 'collection') {
    bodySections.push(renderCollectionGridHtml(collectionItems));
  }

  if (resolvedKind === 'live' && schedule.length > 0) {
    bodySections.push(
      `<div class="schedule-block"><h3 class="sec-title">Up Next &amp; Broadcast Schedule</h3><ul class="ep-list">${schedule
        .map(
          (row) =>
            `<li class="sched-row"><span class="ep-num">${escapeHtml(row.timeLabel)}</span><span>${escapeHtml(row.title)}</span></li>`,
        )
        .join('')}</ul></div>`,
    );
  }

  if (seasons.length > 0) {
    bodySections.push(
      `<div class="seasons" role="tablist" aria-label="Seasons">${seasons
        .map(
          (s) =>
            `<button type="button" role="tab" aria-selected="${s.id === item.activeSeasonId ? 'true' : 'false'}" class="${s.id === item.activeSeasonId ? 'season-active' : ''}" data-season="${escapeHtml(s.id)}">${escapeHtml(s.title)}</button>`,
        )
        .join('')}</div>`,
    );
  }

  if (episodes.length > 0) {
    bodySections.push(
      `<ul class="ep-list">${episodes
        .map((ep, idx) => {
          const epCode = `E${String(ep.episodeNumber ?? idx + 1).padStart(2, '0')}`;
          const pct = typeof ep.progressPct === 'number' ? ep.progressPct : 0;
          const badge = ep.watched ? '✓ Watched' : ep.durationLabel || '24m';

          return `<li><button type="button" class="ep-btn" data-episode="${escapeHtml(ep.id)}"><span class="ep-num">${epCode}</span><span>${escapeHtml(ep.title)}</span><span class="ep-meta">${escapeHtml(badge)}</span>${pct > 0 ? `<span class="ep-bar"><span class="ep-bar-fill" style="width:${pct}%"></span></span>` : ''}</button></li>`;
        })
        .join('')}</ul>`,
    );
  }

  const actionsHtml =
    resolvedKind === 'collection'
      ? collectionItems.length > 0
        ? `<div class="actions"><button type="button" class="primary" data-action="play">${primaryCta}</button></div>`
        : ''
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
