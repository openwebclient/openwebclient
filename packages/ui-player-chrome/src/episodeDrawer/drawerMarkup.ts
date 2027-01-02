import {
  asInteractiveElement,
  bindRovingFocusRow,
  escapeHtml,
  readElementValue,
} from '@openwebclient/ui-kit/dom-utils';
import { EPISODE_DRAWER_STYLES } from './drawerStyles.ts';
import { PLAYER_CHROME_LABEL_KEY, resolvePlayerChromeCopy, type PlayerChromeLabelKey } from '../playerChromeCopy.ts';
import type { EpisodeDrawerCloseDetail, EpisodeDrawerItem, EpisodeDrawerSeason, EpisodeDrawerState } from './types.ts';

const copy = (key: PlayerChromeLabelKey): string => escapeHtml(resolvePlayerChromeCopy(key));

const sanitizeImageSrc = (value: string | undefined): string => {
  const raw = String(value ?? '').trim();
  if (!raw || !/^(?:https?:\/\/|\/|\.\.?\/|data:image\/)/i.test(raw)) return '';
  return raw;
};

/** Resolves the currently active season entry, falling back to the first available season. */
export const resolveActiveSeason = (
  seasons: ReadonlyArray<EpisodeDrawerSeason>,
  activeSeasonNumber: number,
): EpisodeDrawerSeason | null => {
  if (seasons.length === 0) return null;
  return seasons.find((season) => season.seasonNumber === activeSeasonNumber) ?? seasons[0] ?? null;
};

/** Merges a partial state patch into an immutable `EpisodeDrawerState` snapshot. */
export const mergeEpisodeDrawerState = (
  prev: EpisodeDrawerState,
  patch: Partial<EpisodeDrawerState>,
): EpisodeDrawerState => {
  const seasons = patch.seasons !== undefined ? [...patch.seasons] : prev.seasons;
  const candidateSeason = patch.activeSeasonNumber !== undefined ? patch.activeSeasonNumber : prev.activeSeasonNumber;
  const resolved = resolveActiveSeason(seasons, candidateSeason);
  return {
    open: patch.open !== undefined ? Boolean(patch.open) : prev.open,
    seasons,
    activeSeasonNumber: resolved?.seasonNumber ?? candidateSeason,
    currentEpisodeId: patch.currentEpisodeId !== undefined ? patch.currentEpisodeId : prev.currentEpisodeId,
    loading: patch.loading !== undefined ? Boolean(patch.loading) : prev.loading,
    errorMessage: patch.errorMessage !== undefined ? patch.errorMessage : prev.errorMessage,
  };
};

/** Applies a single observed attribute mutation onto an `EpisodeDrawerState` record. */
export const applyDrawerAttribute = (state: EpisodeDrawerState, name: string, value: string | null): void => {
  if (name === 'open') state.open = value !== null && value !== 'false';
  else if (name === 'active-season-number' && value !== null && Number.isFinite(Number(value))) {
    state.activeSeasonNumber = Number(value);
  } else if (name === 'current-episode-id') state.currentEpisodeId = value;
  else if (name === 'loading') state.loading = value !== null && value !== 'false';
  else if (name === 'error-message') state.errorMessage = value;
};

const renderEpisodeCard = (ep: EpisodeDrawerItem, currentEpisodeId: string | null): string => {
  const isCurrent = Boolean(currentEpisodeId && ep.id === currentEpisodeId);
  const safeThumb = sanitizeImageSrc(ep.thumbnailUrl);
  const thumbHtml = safeThumb
    ? `<img class="episode-thumb" src="${escapeHtml(safeThumb)}" alt="" loading="lazy"/>`
    : `<span class="episode-num">${escapeHtml(`E${ep.episodeNumber}`)}</span>`;
  const durationHtml = ep.durationLabel ? `<span class="episode-duration">${escapeHtml(ep.durationLabel)}</span>` : '';
  const activeBadgeHtml = isCurrent ? `<span class="episode-active-badge">${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_PLAYING_BADGE)}</span>` : '';
  const summaryHtml = ep.summary ? `<p class="episode-summary">${escapeHtml(ep.summary)}</p>` : '';

  const pct = typeof ep.progressPercent === 'number' && Number.isFinite(ep.progressPercent)
    ? Math.min(100, Math.max(0, Math.round(ep.progressPercent))) : 0;
  const progressHtml = pct > 0
    ? `<div class="episode-progress" aria-hidden="true"><div class="episode-progress-fill" style="width:${pct}%"></div></div>` : '';
  return `<div class="episode-item" role="listitem"><button type="button" class="episode-btn" data-episode-id="${escapeHtml(ep.id)}" data-season-number="${ep.seasonNumber}"${isCurrent ? ' aria-current="true"' : ''}><div class="episode-thumb-wrap">${thumbHtml}</div><div class="episode-meta"><div class="episode-top"><span class="episode-heading">${escapeHtml(`${ep.episodeNumber}. ${ep.title}`)}</span>${activeBadgeHtml}${durationHtml}</div>${summaryHtml}${progressHtml}</div></button></div>`;
};

const renderSeasonControls = (seasons: ReadonlyArray<EpisodeDrawerSeason>, activeSeasonNumber: number): string => {
  if (seasons.length === 0) return '';
  const tabsHtml = seasons.map((s) => `<button type="button" role="tab" class="season-tab" data-season-number="${s.seasonNumber}" aria-selected="${s.seasonNumber === activeSeasonNumber ? 'true' : 'false'}">${escapeHtml(s.label)}</button>`).join('');
  const optionsHtml = seasons.map((s) => `<option value="${s.seasonNumber}"${s.seasonNumber === activeSeasonNumber ? ' selected' : ''}>${escapeHtml(s.label)}</option>`).join('');
  return `<div class="season-bar"><div class="season-tabs" role="tablist" aria-label="${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_SEASONS_ARIA)}">${tabsHtml}</div><select class="season-select" aria-label="${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_SELECT_SEASON_ARIA)}">${optionsHtml}</select></div>`;
};

const renderBodyContent = (state: EpisodeDrawerState, activeSeason: EpisodeDrawerSeason | null): string => {
  if (state.loading) return `<div class="state-card loading-card" role="status" aria-live="polite" aria-busy="true">${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_LOADING)}</div>`;
  if (state.errorMessage) return `<div class="state-card error-card" role="alert"><strong>${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_ERROR_TITLE)}</strong><p>${escapeHtml(state.errorMessage)}</p></div>`;
  if (!activeSeason || activeSeason.episodes.length === 0) return `<div class="state-card empty-card"><p>${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_EMPTY)}</p></div>`;
  return `<div class="episode-list" role="list">${activeSeason.episodes.map((ep) => renderEpisodeCard(ep, state.currentEpisodeId)).join('')}</div>`;
};

/** Renders the complete escaped Shadow DOM markup for `<sbc-episode-drawer>`. */
export const renderEpisodeDrawerMarkup = (state: EpisodeDrawerState): string => {
  if (!state.open) return '';
  const activeSeason = resolveActiveSeason(state.seasons, state.activeSeasonNumber);
  const resolvedSeasonNumber = activeSeason?.seasonNumber ?? state.activeSeasonNumber;
  const showSeasons = !state.loading && !state.errorMessage && state.seasons.length > 0;
  return `<style>${EPISODE_DRAWER_STYLES}</style><div class="drawer-backdrop"><section class="drawer-panel" role="dialog" aria-modal="true" aria-label="${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_TITLE)}"><header class="drawer-header"><h2 class="drawer-title">${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_TITLE)}</h2><button type="button" class="close-btn" data-action="close" aria-label="${copy(PLAYER_CHROME_LABEL_KEY.DRAWER_CLOSE_ARIA)}">✕</button></header>${showSeasons ? renderSeasonControls(state.seasons, resolvedSeasonNumber) : ''}<div class="drawer-body">${renderBodyContent(state, activeSeason)}</div></section></div>`;
};

/** Creates the default closed `EpisodeDrawerState`. */
export const createInitialDrawerState = (): EpisodeDrawerState => {
  return { open: false, seasons: [], activeSeasonNumber: 1, currentEpisodeId: null, loading: false, errorMessage: null };
};

/** Focuses the active episode, first episode, or close button when the drawer opens. */
export const focusInitialDrawerControl = (root: ShadowRoot): void => {
  const target = root.querySelector('[aria-current="true"]')
    ?? root.querySelector('button.episode-btn')
    ?? root.querySelector('[data-action="close"]');
  asInteractiveElement(target)?.focus?.();
};

/** Binds Shadow DOM interaction handlers for the episode drawer and returns cleanup. */
export const bindEpisodeDrawerEvents = (
  root: ShadowRoot,
  handlers: {
    onClose: (reason: EpisodeDrawerCloseDetail['reason']) => void;
    onSelectSeason: (seasonNumber: number) => void;
    onSelectEpisode: (episodeId: string) => void;
  },
): () => void => {
  const backdrop = root.querySelector('.drawer-backdrop');
  backdrop?.addEventListener('click', (e) => { if (e.target === backdrop) handlers.onClose('backdrop'); });
  root.querySelector('[data-action="close"]')?.addEventListener('click', () => handlers.onClose('button'));
  root.querySelectorAll('button.season-tab').forEach((tab) => {
    tab.addEventListener('click', () => handlers.onSelectSeason(Number(tab.getAttribute('data-season-number'))));
  });
  root.querySelector('select.season-select')?.addEventListener('change', (e) => {
    handlers.onSelectSeason(Number(readElementValue(e.target)));
  });

  root.querySelectorAll('button[data-episode-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-episode-id');
      if (id) handlers.onSelectEpisode(id);
    });
  });
  return bindRovingFocusRow(asInteractiveElement(root.querySelector('.episode-list')), 'button[data-episode-id]', { orientation: 'vertical' });
};
