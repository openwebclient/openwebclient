import { ensureSharedChildEl } from './domHelpers.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Minimal `<sbc-content-details>` element contract. */
export interface SharedContentDetailsElementLike extends HTMLElement {
  inWatchlist?: boolean | undefined;
  item?: object | null | undefined;
}

/** Minimal catalog entry shape supporting direct IDs and nested season episodes. */
export interface DetailsCatalogEntryLike {
  readonly id: string;
  readonly seasons?: ReadonlyArray<{ readonly episodes?: ReadonlyArray<{ readonly id?: string }> }>;
  readonly episodes?: ReadonlyArray<{ readonly id?: string }>;
}

/** Resolves a `/details/:id` target by direct item ID or nested episode ID (e.g. `ep-201`). */
export const resolveCatalogDetailsTarget = <T extends DetailsCatalogEntryLike>(
  items: ReadonlyArray<T>,
  rawId: string,
  fallbackToFirst = false,
): T | null => {
  const id = rawId.trim();
  if (!id) return fallbackToFirst ? (items[0] ?? null) : null;

  const direct = items.find((entry) => entry.id === id);
  if (direct) return direct;

  for (const entry of items) {
    if (entry.episodes?.some((ep) => ep.id === id)) return entry;
    if (entry.seasons?.some((season) => season.episodes?.some((ep) => ep.id === id))) return entry;
  }

  return fallbackToFirst ? (items[0] ?? null) : null;
};

/** Options for rendering the shared `/details/:id` view. */
export interface SharedDetailsViewOptions<T extends DetailsCatalogEntryLike = DetailsCatalogEntryLike> {
  readonly host?: HTMLElement | null;
  readonly detailsEl?: SharedContentDetailsElementLike | null;
  readonly items: ReadonlyArray<T>;
  readonly routeId: string;
  readonly isInWatchlist: (item: T) => boolean;
  readonly buildItemDetails: (item: T, inWatchlist: boolean) => object;
}

/** Renders `/details/:id` or a clean "Title not found" state when `routeId` does not exist. */
export const renderSharedDetailsView = <T extends DetailsCatalogEntryLike>(
  options: SharedDetailsViewOptions<T>,
): T | null => {
  const detailsEl =
    options.detailsEl ??
    (options.host ? ensureSharedChildEl<SharedContentDetailsElementLike>(options.host, SBC_TAGS.CONTENT_DETAILS, SBC_TAGS.CONTENT_DETAILS) : null);
  const parent = options.host ?? detailsEl?.parentElement ?? null;
  const target = resolveCatalogDetailsTarget(options.items, options.routeId, false);

  const notFoundEl = parent?.querySelector<HTMLElement>('[data-details-not-found="true"]') ?? null;

  if (!target) {
    if (detailsEl) {
      detailsEl.hidden = true;
      detailsEl.item = null;
    }
    if (parent && typeof document !== 'undefined') {
      const emptyEl = notFoundEl ?? ensureSharedChildEl(parent, '[data-details-not-found="true"]', 'div', (el) => {
        el.setAttribute('data-details-not-found', 'true');
        el.className = 'sbc-empty-card';
      });
      emptyEl.hidden = false;
      emptyEl.innerHTML = '<h2>Title not found</h2><p>The requested title or episode could not be found in the active catalog.</p>';
    }
    return null;
  }

  if (notFoundEl) notFoundEl.hidden = true;
  if (detailsEl) {
    detailsEl.hidden = false;
    const saved = options.isInWatchlist(target);
    detailsEl.inWatchlist = saved;
    detailsEl.item = options.buildItemDetails(target, saved);
  }
  return target;
};

/** Options for rendering the shared `/library/:category` collection view. */
export interface SharedLibraryViewOptions {
  readonly host?: HTMLElement | null;
  readonly libraryEl?: SharedContentDetailsElementLike | null;
  readonly category: string;
  readonly buildCollectionDetails: (category: string) => object;
}

/** Renders the shared `/library/:category` collection panel. */
export const renderSharedLibraryView = (options: SharedLibraryViewOptions): void => {
  const libraryEl =
    options.libraryEl ??
    (options.host ? ensureSharedChildEl<SharedContentDetailsElementLike>(options.host, SBC_TAGS.CONTENT_DETAILS, SBC_TAGS.CONTENT_DETAILS) : null);
  if (!libraryEl) return;
  libraryEl.item = options.buildCollectionDetails(options.category || 'all');
};
