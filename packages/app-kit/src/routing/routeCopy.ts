import type { AppViewId } from './types.ts';

/** Display title and subtitle copy for a shared route view. */
export interface SharedRouteCopyEntry {
  readonly title: string;
  readonly subtitle: string;
}

/** Lazy-loaded display copy for all 39 canonical OpenClient route views (`@openwebclient/app-kit/routing/copy`). */
export const SHARED_ROUTE_COPY: Readonly<Record<AppViewId, SharedRouteCopyEntry>> = Object.freeze({
  home: { title: 'Featured Cinema', subtitle: 'Curated open-source & live streaming rails.' },
  browse: { title: 'Browse Full Catalog', subtitle: 'Filter titles by genre or benchmark virtualized rails.' },
  libraries: { title: 'Media Libraries', subtitle: 'Browse libraries or start playback.' },
  library: { title: 'Library Collections', subtitle: 'Browse curated collections and multi-part series.' },
  details: { title: 'Title Details', subtitle: 'Inspect synopsis, cast, seasons, and playback options.' },
  player: { title: 'Adaptive Video Player', subtitle: 'Adaptive HLS, DASH, and MP4 playback with WebVTT/ASS captions.' },
  'open-media': { title: 'Open Media', subtitle: 'Play local files or network HLS/DASH/MP4 streams natively.' },
  comics: { title: 'Comics & Manga', subtitle: 'Browse open-source webcomics, Golden Age issues, and RTL manga series.' },
  reader: { title: 'Reader', subtitle: 'Full-theater Viz-style comic and manga reader.' },
  'live-tv': { title: 'Live TV & Broadcasts', subtitle: 'Tune 24/7 live HLS channels or import public M3U playlists.' },
  'live-countdown': { title: 'Live Countdown', subtitle: 'Upcoming live broadcast schedule and countdown.' },
  'end-slate': { title: 'Up Next', subtitle: 'Post-playback recommendations and auto-advance.' },
  search: { title: 'Search Catalog', subtitle: 'Instant search across movies, series, live channels, and comics.' },
  calendar: { title: 'Release Calendar', subtitle: 'Upcoming episodes and broadcast schedule.' },
  lists: { title: 'Custom Lists', subtitle: 'User-curated media lists and collections.' },
  watchlist: { title: 'My List', subtitle: 'Titles saved for quick playback appear here.' },
  history: { title: 'Watch History', subtitle: 'Recently played titles and streams.' },
  community: { title: 'Community & Trailers', subtitle: 'Trailer previews and viewer discussions.' },
  syncplay: { title: 'SyncPlay Watch Party', subtitle: 'Synchronized group playback rooms.' },
  music: { title: 'Music & Soundtracks', subtitle: 'Albums, tracklists, lyrics, and audio chapters.' },
  photos: { title: 'Photo Gallery', subtitle: 'High-resolution studio key-frame stills.' },
  downloads: { title: 'Offline Downloads', subtitle: 'Manage cached offline media queue.' },
  cast: { title: 'Cast Targets', subtitle: 'Select remote casting devices and active sessions.' },
  profiles: { title: 'Household Profiles', subtitle: 'Switch active viewer profiles without reloading.' },
  'profile-customize': { title: 'Customize Profile', subtitle: 'Edit profile avatar, display name, and preferences.' },
  servers: { title: 'Connect Media Server', subtitle: 'Manage saved Jellyfin, OTT, or LAN gateway servers.' },
  plans: { title: 'Subscription Plans', subtitle: 'Compare tiers and manage OTT billing.' },
  settings: { title: 'Playback & Device Settings', subtitle: 'Adjust language, captions, servers, and active DeviceContext.' },
  admin: { title: 'Server Admin Console', subtitle: 'Server health, hardware acceleration, and scheduled tasks.' },
  wizard: { title: 'Server Setup Wizard', subtitle: 'Initial server configuration and library setup.' },
  metadata: { title: 'Metadata Editor', subtitle: 'Edit item title, overview, and rating metadata.' },
  auth: { title: 'Sign In', subtitle: 'QuickConnect, password, or device-code authentication.' },
  migration: { title: 'Account Migration', subtitle: 'Migrate guest watch state to a full account.' },
  'soft-register': { title: 'Create Account', subtitle: 'Save your progress with optional registration.' },
  tos: { title: 'Terms of Service', subtitle: 'Review and accept updated terms of service.' },
  'force-update': { title: 'Update Required', subtitle: 'Client version update required to continue.' },
  'session-expired': { title: 'Session Expired', subtitle: 'Re-authenticate to resume playback.' },
  onboarding: { title: 'Welcome to OpenClient', subtitle: 'First-run walkthrough and profile setup.' },
  error: { title: 'Error Recovery', subtitle: 'Diagnostic details and recovery actions.' },
});
