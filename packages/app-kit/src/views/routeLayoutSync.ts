/** Canonical 39-route view identifiers shared across OpenClient SPAs. */
export type SharedRouteId =
  | 'home' | 'browse' | 'libraries' | 'library' | 'details' | 'player' | 'open-media'
  | 'comics' | 'reader' | 'live-tv' | 'live-countdown' | 'end-slate' | 'search'
  | 'calendar' | 'lists' | 'watchlist' | 'history' | 'community' | 'syncplay'
  | 'music' | 'photos' | 'downloads' | 'cast' | 'profiles' | 'profile-customize'
  | 'servers' | 'plans' | 'settings' | 'admin' | 'wizard' | 'metadata' | 'auth'
  | 'migration' | 'soft-register' | 'tos' | 'force-update' | 'session-expired'
  | 'onboarding' | 'error';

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

/** Canonical route metadata for all 39 shared OpenClient SPA views. */
export const SHARED_ROUTE_METADATA: Readonly<Record<SharedRouteId, SharedRouteMetadata>> = Object.freeze({
  home: { id: 'home', title: 'Featured Cinema', subtitle: 'Curated open-source & live streaming rails.', layoutVariant: 'cinema-bleed' },
  browse: { id: 'browse', title: 'Browse Full Catalog', subtitle: 'Filter titles by genre or benchmark virtualized rails.', layoutVariant: 'catalog-grid' },
  libraries: { id: 'libraries', title: 'Media Libraries', subtitle: 'Browse libraries or start playback.', layoutVariant: 'catalog-grid' },
  library: { id: 'library', title: 'Library Collections', subtitle: 'Browse curated collections and multi-part series.', layoutVariant: 'catalog-grid' },
  details: { id: 'details', title: 'Title Details', subtitle: 'Inspect synopsis, cast, seasons, and playback options.', layoutVariant: 'catalog-grid' },
  player: { id: 'player', title: 'Adaptive Video Player', subtitle: 'Adaptive HLS, DASH, and MP4 playback with WebVTT/ASS captions.', layoutVariant: 'theater' },
  'open-media': { id: 'open-media', title: 'Open Media', subtitle: 'Play local files or network HLS/DASH/MP4 streams natively.', layoutVariant: 'utility' },
  comics: { id: 'comics', title: 'Comics & Manga', subtitle: 'Browse open-source webcomics, Golden Age issues, and RTL manga series.', layoutVariant: 'catalog-grid' },
  reader: { id: 'reader', title: 'Reader', subtitle: 'Full-theater Viz-style comic and manga reader.', layoutVariant: 'theater' },
  'live-tv': { id: 'live-tv', title: 'Live TV & Broadcasts', subtitle: 'Tune 24/7 live HLS channels or import public M3U playlists.', layoutVariant: 'catalog-grid' },
  'live-countdown': { id: 'live-countdown', title: 'Live Countdown', subtitle: 'Upcoming live broadcast schedule and countdown.', layoutVariant: 'utility' },
  'end-slate': { id: 'end-slate', title: 'Up Next', subtitle: 'Post-playback recommendations and auto-advance.', layoutVariant: 'utility' },
  search: { id: 'search', title: 'Search Catalog', subtitle: 'Instant search across movies, series, live channels, and comics.', layoutVariant: 'catalog-grid' },
  calendar: { id: 'calendar', title: 'Release Calendar', subtitle: 'Upcoming episodes and broadcast schedule.', layoutVariant: 'catalog-grid' },
  lists: { id: 'lists', title: 'Custom Lists', subtitle: 'User-curated media lists and collections.', layoutVariant: 'catalog-grid' },
  watchlist: { id: 'watchlist', title: 'My List', subtitle: 'Titles saved for quick playback appear here.', layoutVariant: 'catalog-grid' },
  history: { id: 'history', title: 'Watch History', subtitle: 'Recently played titles and streams.', layoutVariant: 'catalog-grid' },
  community: { id: 'community', title: 'Community & Trailers', subtitle: 'Trailer previews and viewer discussions.', layoutVariant: 'catalog-grid' },
  syncplay: { id: 'syncplay', title: 'SyncPlay Watch Party', subtitle: 'Synchronized group playback rooms.', layoutVariant: 'utility' },
  music: { id: 'music', title: 'Music & Soundtracks', subtitle: 'Albums, tracklists, lyrics, and audio chapters.', layoutVariant: 'catalog-grid' },
  photos: { id: 'photos', title: 'Photo Gallery', subtitle: 'High-resolution studio key-frame stills.', layoutVariant: 'catalog-grid' },
  downloads: { id: 'downloads', title: 'Offline Downloads', subtitle: 'Manage cached offline media queue.', layoutVariant: 'utility' },
  cast: { id: 'cast', title: 'Cast Targets', subtitle: 'Select remote casting devices and active sessions.', layoutVariant: 'utility' },
  profiles: { id: 'profiles', title: 'Household Profiles', subtitle: 'Switch active viewer profiles without reloading.', layoutVariant: 'utility' },
  'profile-customize': { id: 'profile-customize', title: 'Customize Profile', subtitle: 'Edit profile avatar, display name, and preferences.', layoutVariant: 'utility' },
  servers: { id: 'servers', title: 'Connect Media Server', subtitle: 'Manage saved Jellyfin, OTT, or LAN gateway servers.', layoutVariant: 'utility' },
  plans: { id: 'plans', title: 'Subscription Plans', subtitle: 'Compare tiers and manage OTT billing.', layoutVariant: 'utility' },
  settings: { id: 'settings', title: 'Playback & Device Settings', subtitle: 'Adjust language, captions, servers, and active DeviceContext.', layoutVariant: 'utility' },
  admin: { id: 'admin', title: 'Server Admin Console', subtitle: 'Server health, hardware acceleration, and scheduled tasks.', layoutVariant: 'utility' },
  wizard: { id: 'wizard', title: 'Server Setup Wizard', subtitle: 'Initial server configuration and library setup.', layoutVariant: 'utility' },
  metadata: { id: 'metadata', title: 'Metadata Editor', subtitle: 'Edit item title, overview, and rating metadata.', layoutVariant: 'utility' },
  auth: { id: 'auth', title: 'Sign In', subtitle: 'QuickConnect, password, or device-code authentication.', layoutVariant: 'utility' },
  migration: { id: 'migration', title: 'Account Migration', subtitle: 'Migrate guest watch state to a full account.', layoutVariant: 'utility' },
  'soft-register': { id: 'soft-register', title: 'Create Account', subtitle: 'Save your progress with optional registration.', layoutVariant: 'utility' },
  tos: { id: 'tos', title: 'Terms of Service', subtitle: 'Review and accept updated terms of service.', layoutVariant: 'utility' },
  'force-update': { id: 'force-update', title: 'Update Required', subtitle: 'Client version update required to continue.', layoutVariant: 'utility' },
  'session-expired': { id: 'session-expired', title: 'Session Expired', subtitle: 'Re-authenticate to resume playback.', layoutVariant: 'utility' },
  onboarding: { id: 'onboarding', title: 'Welcome to OpenClient', subtitle: 'First-run walkthrough and profile setup.', layoutVariant: 'utility' },
  error: { id: 'error', title: 'Error Recovery', subtitle: 'Diagnostic details and recovery actions.', layoutVariant: 'utility' },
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
