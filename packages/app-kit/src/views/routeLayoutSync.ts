/** Canonical 12-route view identifiers shared across OpenClient SPAs. */
export type SharedRouteId =
  | 'home'
  | 'browse'
  | 'search'
  | 'library'
  | 'details'
  | 'player'
  | 'live-tv'
  | 'comics'
  | 'reader'
  | 'watchlist'
  | 'profiles'
  | 'settings'
  | 'open-media';

/** Metadata describing a shared route header and layout variant. */
export interface SharedRouteMetadata {
  readonly id: SharedRouteId;
  readonly title: string;
  readonly subtitle: string;
  readonly layoutVariant: 'cinema-bleed' | 'catalog-grid' | 'theater' | 'utility';
}

/** Minimal panel element contract for route visibility toggling. */
export interface RoutePanelElementLike {
  readonly dataset: Record<string, string | undefined>;
  hidden: boolean;
  classList: { toggle(token: string, force?: boolean): boolean };
}

/** Minimal text container contract for route header copy syncing. */
export interface RouteTextElementLike {
  textContent: string | null;
}

/** Canonical route metadata for all 12 shared OpenClient SPA views. */
export const SHARED_ROUTE_METADATA: Readonly<Record<SharedRouteId, SharedRouteMetadata>> = Object.freeze({
  home: { id: 'home', title: 'Featured Cinema', subtitle: 'Curated open-source & live streaming rails.', layoutVariant: 'cinema-bleed' },
  browse: { id: 'browse', title: 'Browse Full Catalog', subtitle: 'Filter titles by genre or benchmark virtualized rails.', layoutVariant: 'catalog-grid' },
  search: { id: 'search', title: 'Search Catalog', subtitle: 'Instant search across movies, series, live channels, and comics.', layoutVariant: 'catalog-grid' },
  library: { id: 'library', title: 'Library Collections', subtitle: 'Browse curated collections and multi-part series.', layoutVariant: 'catalog-grid' },
  details: { id: 'details', title: 'Title Details', subtitle: 'Inspect synopsis, cast, seasons, and playback options.', layoutVariant: 'catalog-grid' },
  player: { id: 'player', title: 'Adaptive Video Player', subtitle: 'Adaptive HLS, DASH, and MP4 playback with WebVTT/ASS captions.', layoutVariant: 'theater' },
  'live-tv': { id: 'live-tv', title: 'Live TV & Broadcasts', subtitle: 'Tune 24/7 live HLS channels or import public M3U playlists.', layoutVariant: 'catalog-grid' },
  comics: { id: 'comics', title: 'Comics & Manga', subtitle: 'Browse open-source webcomics, Golden Age issues, and RTL manga series.', layoutVariant: 'catalog-grid' },
  reader: { id: 'reader', title: 'Reader', subtitle: 'Full-theater Viz-style comic and manga reader.', layoutVariant: 'theater' },
  watchlist: { id: 'watchlist', title: 'My List', subtitle: 'Titles saved for quick playback appear here.', layoutVariant: 'catalog-grid' },
  profiles: { id: 'profiles', title: 'Household Profiles', subtitle: 'Switch active viewer profiles without reloading.', layoutVariant: 'utility' },
  settings: { id: 'settings', title: 'Playback & Device Settings', subtitle: 'Adjust language, captions, and active DeviceContext.', layoutVariant: 'utility' },
  'open-media': { id: 'open-media', title: 'Open Media', subtitle: 'Play local files or network HLS/DASH/MP4 streams natively.', layoutVariant: 'utility' },
});

/** Type guard checking whether a string is a canonical `SharedRouteId`. */
export const isSharedRouteId = (value: string): value is SharedRouteId =>
  Object.prototype.hasOwnProperty.call(SHARED_ROUTE_METADATA, value);

/** Synchronizes `data-active-view` on `<main>` and toggles `.active` / `hidden` across route panels. */
export const syncRouteViewLayout = (
  mainEl: { setAttribute(name: string, value: string): void } | null | undefined,
  routeId: SharedRouteId,
  panels?: ReadonlyArray<RoutePanelElementLike>,
): SharedRouteMetadata => {
  mainEl?.setAttribute('data-active-view', routeId);
  if (panels) {
    for (const panel of panels) {
      const isActive = panel.dataset['panel'] === routeId;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    }
  }
  return SHARED_ROUTE_METADATA[routeId];
};

/** Synchronizes route header title and subtitle text elements from `SHARED_ROUTE_METADATA` or overrides. */
export const syncRouteHeaderCopy = (
  headingEl: RouteTextElementLike | null | undefined,
  subtitleEl: RouteTextElementLike | null | undefined,
  routeId: SharedRouteId,
  overrides?: { readonly title?: string; readonly subtitle?: string },
): void => {
  const meta = SHARED_ROUTE_METADATA[routeId];
  if (headingEl) headingEl.textContent = overrides?.title ?? meta.title;
  if (subtitleEl) subtitleEl.textContent = overrides?.subtitle ?? meta.subtitle;
};
