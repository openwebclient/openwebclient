import { escapeHtml, sanitizeCssUrl } from '@openwebclient/ui-kit/dom-utils';
import type { NextEpisodeItem, NextEpisodeState } from './types.ts';

/** Formats season and episode metadata into a compact badge string (e.g. `S2 E4`). */
export const formatEpisodeBadge = (item: NextEpisodeItem | null | undefined): string => {
  if (!item) return '';
  const explicit = item.episodeLabel?.trim();
  if (explicit) return explicit;

  const parts: string[] = [];
  if (typeof item.seasonNumber === 'number' && Number.isFinite(item.seasonNumber) && item.seasonNumber >= 0) {
    parts.push(`S${Math.floor(item.seasonNumber)}`);
  }
  if (typeof item.episodeNumber === 'number' && Number.isFinite(item.episodeNumber) && item.episodeNumber >= 0) {
    parts.push(`E${Math.floor(item.episodeNumber)}`);
  }
  return parts.join(' ');
};

/** Formats the live countdown or static `Up Next` prompt from the current card state. */
export const formatNextEpisodeCountdown = (state: NextEpisodeState): string => {
  if (!state.visible || !state.item) return '';
  return state.autoplayNext ? `Starting in ${Math.max(0, Math.ceil(state.countdownSec))}s` : 'Up Next';
};

/** Returns a stable identity key for incremental next-episode card DOM updates. */
export const itemKeyFor = (item: NextEpisodeItem | null): string => {
  return item ? `${item.id ?? ''}:${item.title}` : '';
};

/** Builds escaped, sanitized HTML markup for the accessible next-episode card. */
export const renderNextEpisodeCardMarkup = (state: NextEpisodeState): string => {
  const active = Boolean(state.visible && state.item);
  const item = state.item;
  const title = item?.title ?? '';
  const series = item?.seriesTitle?.trim() ?? '';

  const badge = formatEpisodeBadge(item);
  const safeThumb = sanitizeCssUrl(item?.thumbnailUrl);
  const hiddenAttr = active ? '' : ' hidden';
  const disabledAttr = active ? '' : ' disabled aria-disabled="true"';

  const thumb = safeThumb
    ? `<div class="sbc-next-episode-thumb" data-next-episode-thumb="true" role="img" aria-label="${escapeHtml(title)}" style="background-image:url('${escapeHtml(safeThumb)}')"></div>`
    : '';
  const seriesEl = series ? `<span class="sbc-next-episode-series" data-next-episode-series="true">${escapeHtml(series)}</span>` : '';
  const badgeEl = badge ? `<span class="sbc-next-episode-badge" data-next-episode-badge="true">${escapeHtml(badge)}</span>` : '';

  return `<section class="sbc-next-episode-card" data-next-episode-card="true" data-item-key="${escapeHtml(itemKeyFor(item))}" data-active="${active ? 'true' : 'false'}" role="region" aria-label="Up Next" aria-hidden="${active ? 'false' : 'true'}"${hiddenAttr}>`
    + thumb
    + `<div class="sbc-next-episode-meta"><p class="sbc-next-episode-countdown" data-next-episode-countdown="true" role="status" aria-live="polite">${escapeHtml(formatNextEpisodeCountdown(state))}</p>${seriesEl}${badgeEl}<strong class="sbc-next-episode-title" data-next-episode-title="true">${escapeHtml(title)}</strong></div>`
    + `<div class="sbc-next-episode-actions" role="group" aria-label="Next episode actions">`
    + `<button type="button" data-next-episode-action="play-next" aria-label="${escapeHtml(title ? `Play Next: ${title}` : 'Play Next')}"${disabledAttr}>Play Next</button>`
    + `<button type="button" data-next-episode-action="cancel" aria-label="Cancel next episode"${disabledAttr}>Cancel</button>`
    + `<button type="button" data-next-episode-action="replay" aria-label="Replay current episode"${disabledAttr}>Replay</button>`
    + `</div></section>`;
};
