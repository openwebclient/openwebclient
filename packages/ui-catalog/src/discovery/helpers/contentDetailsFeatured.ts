import type { MediaEpisode } from '@openwebclient/data-types/media';
import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { CATALOG_DETAILS_LABEL_KEY, resolveCatalogDetailsCopy } from '../../catalogDetailsCopy.ts';

/** Episode entry with optional anime episode number, watched state, and resume progress. */
export interface ContentEpisodeLike extends MediaEpisode {
  episodeNumber?: number;
  watched?: boolean;
  progressPct?: number;
}

/** Featured Next-Up / Continue-Watching episode displayed at the top of series details. */
export interface ContentFeaturedEpisode extends ContentEpisodeLike {
  seasonNumber?: number;
  seriesTitle?: string;
  ctaLabel?: string;
  posterUrl?: string;
  backdropUrl?: string;
  synopsis?: string;
}

/** Renders the Netflix-style featured Next-Up / Continue-Watching episode card. */
export const renderFeaturedEpisodeHtml = (ep: ContentFeaturedEpisode, busyEpisodeId?: string | null): string => {
  const sPart = typeof ep.seasonNumber === 'number' && ep.seasonNumber > 0 ? `S${String(ep.seasonNumber).padStart(2, '0')}` : '';
  const ePart = typeof ep.episodeNumber === 'number' && ep.episodeNumber > 0 ? `E${String(ep.episodeNumber).padStart(2, '0')}` : '';
  const code = `${sPart}${ePart}`;

  const pct = typeof ep.progressPct === 'number' && ep.progressPct > 0 ? Math.min(100, Math.max(0, Math.round(ep.progressPct))) : 0;
  const heading = resolveCatalogDetailsCopy(pct > 0 ? CATALOG_DETAILS_LABEL_KEY.DETAILS_CONTINUE_WATCHING : CATALOG_DETAILS_LABEL_KEY.DETAILS_NEXT_UP);
  const busy = busyEpisodeId === ep.id;

  const cta = busy
    ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_LOADING)
    : (ep.ctaLabel || resolveCatalogDetailsCopy(pct > 0 ? CATALOG_DETAILS_LABEL_KEY.DETAILS_RESUME_EPISODE : CATALOG_DETAILS_LABEL_KEY.DETAILS_PLAY_NEXT_EPISODE));
  const art = ep.backdropUrl || ep.posterUrl;
  const epMeta = [code, ep.durationLabel].filter(Boolean).join(' · ');

  return `<section class="featured-ep-card" aria-label="${heading}">
    ${art ? `<img class="featured-ep-thumb" src="${escapeHtml(art)}" alt="${escapeHtml(ep.title)}" loading="lazy" />` : ''}
    <div class="featured-ep-body">
      <div class="featured-ep-kicker">${heading}${epMeta ? ` · ${escapeHtml(epMeta)}` : ''}</div>
      <h3 class="featured-ep-title">${escapeHtml(ep.title)}</h3>
      ${ep.synopsis ? `<p class="featured-ep-synopsis">${escapeHtml(ep.synopsis)}</p>` : ''}
      ${pct > 0 ? `<div class="ep-bar"><div class="ep-bar-fill" style="width:${pct}%"></div></div>` : ''}
      <button type="button" class="primary featured-ep-cta" data-featured-episode="${escapeHtml(ep.id)}"${busy ? ' aria-disabled="true" aria-busy="true"' : ''}>${escapeHtml(cta)}</button>
    </div>
  </section>`;
};
