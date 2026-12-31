import { ensureSharedChildEl, renderSharedPanelHeader } from './domHelpers.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Minimal `<sbc-recycler-rail>` element contract. */
export interface SharedRecyclerRailElementLike extends HTMLElement {
  titleText?: string | null | undefined;
  items?: ReadonlyArray<object> | null | undefined;
}

/** Minimal `<sbc-carousel>` element contract for watchlist rendering. */
export interface SharedWatchlistCarouselElementLike extends HTMLElement {
  items?: ReadonlyArray<object> | null | undefined;
}

/** Minimal `<sbc-search-view>` element contract. */
export interface SharedSearchViewElementLike extends HTMLElement {
  showVirtualKeyboard?: boolean | undefined;
  query?: string | null | undefined;
  results?: ReadonlyArray<object> | null | undefined;
}

/** Options for rendering the shared `/browse` catalog view. */
export interface SharedBrowseViewOptions<T extends object = Record<string, unknown>> {
  readonly host?: HTMLElement | null;
  readonly browseEl?: SharedRecyclerRailElementLike | null;
  readonly filtersEl?: HTMLElement | null;
  readonly scaleEl?: HTMLElement | null;
  readonly activeCategory: string;
  readonly activeScale: number;
  readonly baseItems: ReadonlyArray<T>;
  readonly buildScaledItems: (scale: number, baseItems?: ReadonlyArray<T>) => ReadonlyArray<T>;
  readonly matchesCategory: (item: T, category: string) => boolean;
}

/** Renders `/browse` filter pills, load-test scale controls, and `<sbc-recycler-rail>`. */
export const renderSharedBrowseView = <T extends object>(
  options: SharedBrowseViewOptions<T>,
): ReadonlyArray<T> => {
  options.filtersEl
    ?.querySelectorAll<HTMLButtonElement>('button[data-category]')
    .forEach((btn) => btn.classList.toggle('active', btn.dataset['category'] === options.activeCategory));
  options.scaleEl
    ?.querySelectorAll<HTMLButtonElement>('button[data-scale]')
    .forEach((btn) => btn.classList.toggle('active', Number(btn.dataset['scale']) === options.activeScale));

  const browseEl =
    options.browseEl ??
    (options.host ? ensureSharedChildEl<SharedRecyclerRailElementLike>(options.host, SBC_TAGS.RECYCLER_RAIL, SBC_TAGS.RECYCLER_RAIL) : null);
  const pool =
    options.activeScale > 0
      ? options.buildScaledItems(options.activeScale, options.baseItems)
      : options.baseItems;
  const filtered =
    options.activeCategory === 'all'
      ? pool
      : pool.filter((item) => options.matchesCategory(item, options.activeCategory));

  if (browseEl) {
    browseEl.titleText =
      options.activeCategory === 'all'
        ? `All Open-Source Titles (${filtered.length})`
        : `${options.activeCategory.toUpperCase()} (${filtered.length})`;
    browseEl.items = [...filtered];
  }
  return filtered;
};

/** Options for rendering the shared `/watchlist` view. */
export interface SharedWatchlistViewOptions {
  readonly host?: HTMLElement | null;
  readonly watchlistEl?: SharedWatchlistCarouselElementLike | null;
  readonly emptyEl?: HTMLElement | null;
  readonly items: ReadonlyArray<object>;
}

/** Renders `/watchlist` empty callout and `<sbc-carousel>` with saved titles. */
export const renderSharedWatchlistView = (options: SharedWatchlistViewOptions): void => {
  if (options.host) {
    renderSharedPanelHeader(options.host, 'My List', 'Saved titles appear here across reloads.');
  }

  const emptyEl = options.emptyEl;
  const watchlistEl =
    options.watchlistEl ??
    (options.host ? ensureSharedChildEl<SharedWatchlistCarouselElementLike>(options.host, SBC_TAGS.CAROUSEL, SBC_TAGS.CAROUSEL) : null);

  if (emptyEl) emptyEl.hidden = options.items.length > 0;
  if (watchlistEl) {
    watchlistEl.hidden = options.items.length === 0;
    watchlistEl.items = [...options.items];
  }
};

/** Options for rendering the shared `/search` view. */
export interface SharedSearchViewOptions<T extends object = Record<string, unknown>> {
  readonly host?: HTMLElement | null;
  readonly searchViewEl?: SharedSearchViewElementLike | null;
  readonly query: string;
  readonly showVirtualKeyboard: boolean;
  readonly items: ReadonlyArray<T>;
  readonly matchesQuery?: (item: T, normalizedQuery: string) => boolean;
}

/** Filters the active catalog and updates `<sbc-search-view>` for `/search`. */
export const renderSharedSearchView = <T extends object>(
  options: SharedSearchViewOptions<T>,
): ReadonlyArray<T> => {
  const searchViewEl =
    options.searchViewEl ??
    (options.host ? ensureSharedChildEl<SharedSearchViewElementLike>(options.host, SBC_TAGS.SEARCH_VIEW, SBC_TAGS.SEARCH_VIEW) : null);
  const q = options.query.trim().toLowerCase();
  const matches =
    options.matchesQuery ??
    ((item: T, normQ: string) =>
      `${String(Reflect.get(item, 'title') ?? '')} ${String(Reflect.get(item, 'kind') ?? '')} ${String(Reflect.get(item, 'category') ?? '')} ${String(Reflect.get(item, 'synopsis') ?? '')}`
        .toLowerCase()
        .includes(normQ));
  const results = q ? options.items.filter((item) => matches(item, q)) : [...options.items];

  if (searchViewEl) {
    searchViewEl.showVirtualKeyboard = options.showVirtualKeyboard;
    searchViewEl.query = options.query;
    searchViewEl.results = results;
  }
  return results;
};
