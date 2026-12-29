import { renderSharedComicsView, renderSharedReaderView } from '@openwebclient/app-kit/reader';
import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import { renderSharedLibraryView } from '@openwebclient/app-kit/views/details';
import {
  renderSharedBrowseView,
  renderSharedSearchView,
  renderSharedWatchlistView,
} from '@openwebclient/app-kit/views/catalog';
import {
  renderSharedLiveTvView,
  renderSharedOpenMediaView,
  renderSharedProfilesView,
} from '@openwebclient/app-kit/views/media';
import { COMIC_CATALOG_ITEMS, COMIC_SERIES_ITEMS } from '@openwebclient/backend-mock';
import type { SbcBookReader } from '@openwebclient/ui-reader';
import type { SbcCarousel, SbcContentDetails, SbcSearchView } from '@openwebclient/ui-catalog';
import type { SbcLiveTvGuide, SbcSourceLauncher } from '@openwebclient/ui-player-chrome';
import type { SbcProfileSwitcher } from '@openwebclient/ui-account';
import type { SbcRecyclerRail } from '@openwebclient/ui-recycler';
import { buildWorkbenchCollectionDetails, buildWorkbenchLoadItems, resolveWorkbenchCatalogPool } from '../../features/catalog/index.ts';
import { initWorkbenchLiveTv } from '../../features/live-tv/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

const seededGuides = new WeakSet<object>();

const BROWSE_GENRES: ReadonlyArray<readonly [string, string]> = [
  ['all', 'All Titles'], ['anime', 'Anime & Animation'], ['combat', 'Boxing & Combat'],
  ['scifi', 'Sci-Fi & Cyber'], ['noir', 'Film Noir'], ['documentary', 'Space & Nature'],
  ['music', 'Concerts & Music'], ['sports', 'Sports Arena'],
];

const BROWSE_SCALES: ReadonlyArray<readonly [string, string]> = [
  ['0', 'Curated · Real Catalog'], ['108', 'Load Test · 108 Clones'],
  ['250', 'Load Test · 250 Clones'], ['500', 'Stress · 500 Clones'],
];

const pillsHtml = (items: ReadonlyArray<readonly [string, string]>, attr: string, active: string): string =>
  items.map(([v, l]) => `<button type="button" class="sbc-action-pill filter-pill${v === active ? ' active' : ''}" data-${attr}="${v}" data-focusable="true">${l}</button>`).join('');

/** Declarative core shared view renderers delegating directly to `@openwebclient/app-kit/views` & `@openwebclient/app-kit/reader`. */
export const renderBrowseView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(host, 'Browse Full Open-Source Catalog', 'Filter titles by genre or benchmark virtualized <sbc-recycler-rail> load-test modes.');

  const filtersEl = ensureSharedChildEl(host, '#browse-filters', 'div', (el) => {
    el.id = 'browse-filters'; el.className = 'filter-row';
    el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'Filter catalog by genre');
    el.innerHTML = pillsHtml(BROWSE_GENRES, 'category', ctx.activeCategory);
  });

  const scaleEl = ensureSharedChildEl(host, '#browse-scale', 'div', (el) => {
    el.id = 'browse-scale'; el.className = 'filter-row';
    el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'Catalog load-test scale');
    el.innerHTML = pillsHtml(BROWSE_SCALES, 'scale', String(ctx.activeScale));
  });

  const browseEl = ensureSharedChildEl<SbcRecyclerRail>(host, '#browse-carousel', 'sbc-recycler-rail', (el) => {
    el.id = 'browse-carousel'; el.setAttribute('title', 'Filtered Catalog');
  });

  renderSharedBrowseView({
    browseEl, filtersEl, scaleEl, activeCategory: ctx.activeCategory, activeScale: ctx.activeScale,
    baseItems: ctx.activeItems, buildScaledItems: buildWorkbenchLoadItems, matchesCategory: (item, cat) => item.category === cat,
  });
};

export const renderComicsView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(host, 'Comics & Manga', 'Browse copyright-safe & public-domain webcomics, Golden Age issues, and right-to-left (RTL) manga series.');
  const comicPickerEl = ensureSharedChildEl(host, '#comic-picker', 'div', (el) => {
    el.id = 'comic-picker'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Comics and Manga series catalog');
  });
  renderSharedComicsView({ comicPickerEl, seriesItems: COMIC_SERIES_ITEMS, activeComicId: ctx.activeComicId });
};

export const renderReaderView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  const bookReaderEl = ensureSharedChildEl<SbcBookReader>(host, '#book-reader', 'sbc-book-reader', (el) => { el.id = 'book-reader'; });
  const fallbackChapterId = COMIC_CATALOG_ITEMS.find((c) => c.kind === 'ComicChapter')?.id;
  renderSharedReaderView({
    route: ctx.route, params: ctx.params, bookReaderEl, router: ctx.router,
    items: resolveWorkbenchCatalogPool(ctx.activeItems), activeComicId: ctx.activeComicId,
    ...(fallbackChapterId !== undefined ? { fallbackChapterId } : {}),
  });
};

export const renderLibraryView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  const libraryEl = ensureSharedChildEl<SbcContentDetails>(host, '#library-details', 'sbc-content-details', (el) => { el.id = 'library-details'; });
  const category = ctx.params['id'] ?? ctx.params['category'] ?? 'all';
  renderSharedLibraryView({ libraryEl, category: category || 'all', buildCollectionDetails: (cat) => buildWorkbenchCollectionDetails(cat, ctx.activeItems) });
};

export const renderLiveTvView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(host, 'Live TV & Public IPTV Broadcasts', 'Tune verified 24/7 live HLS IPTV channels or import any public .m3u playlist.');
  const guideEl = ensureSharedChildEl<SbcLiveTvGuide>(host, '#live-tv-guide', 'sbc-live-tv-guide', (el) => { el.id = 'live-tv-guide'; });
  renderSharedLiveTvView({ guideEl, seededGuides, initGuide: initWorkbenchLiveTv });
};

export const renderOpenMediaView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(host, 'Open Media (Universal Local & Network Player)', 'Play local video/audio & subtitle files directly from your machine, or open HLS/DASH/MP4/gateway streams natively.');
  const launcherEl = ensureSharedChildEl<SbcSourceLauncher>(host, '#source-launcher', 'sbc-source-launcher', (el) => { el.id = 'source-launcher'; });
  renderSharedOpenMediaView({ launcherEl, deviceContext: ctx.deviceContext, eventBus: ctx.eventBus });
};

export const renderProfilesView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host || !ctx.activeBackend) return;
  renderSharedPanelHeader(host, 'Household Profiles', 'Switch active household viewer profiles without reloading the page.');
  const profilesEl = ensureSharedChildEl<SbcProfileSwitcher>(host, '#profiles', 'sbc-profile-switcher', (el) => { el.id = 'profiles'; });
  renderSharedProfilesView({ profilesEl, profiles: ctx.activeBackend.profiles });
};

export const renderSearchView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(host, 'Search Catalog', 'Try searching "Sintel", "Joe Louis", "Boxing", "Grappling", "Steel", "Fleischer", or "Bunny".');
  const searchViewEl = ensureSharedChildEl<SbcSearchView>(host, '#search-view', 'sbc-search-view', (el) => { el.id = 'search-view'; });
  renderSharedSearchView({ searchViewEl, query: ctx.searchQuery, showVirtualKeyboard: ctx.requiresVirtualKeyboard, items: ctx.activeItems });
};

export const renderWatchlistView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(host, 'My List', 'Titles you save via "+ My List" on the Home hero appear here immediately.');

  const emptyEl = ensureSharedChildEl(host, '#watchlist-empty', 'div', (el) => {
    el.id = 'watchlist-empty'; el.className = 'empty-card';
    el.innerHTML = 'Your list is empty. Go to <strong>Home</strong> and click <strong>+ My List</strong> to add a title.';
  });

  const watchlistEl = ensureSharedChildEl<SbcCarousel>(host, '#watchlist-carousel', 'sbc-carousel', (el) => {
    el.id = 'watchlist-carousel'; el.setAttribute('title', 'Saved Titles');
  });
  renderSharedWatchlistView({ watchlistEl, emptyEl, items: ctx.savedWatchlist });
};
