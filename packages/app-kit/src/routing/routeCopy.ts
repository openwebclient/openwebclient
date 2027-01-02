import type { AppViewId } from './types.ts';
import { APP_VIEW_ID } from './viewIds.ts';

/** Display title and subtitle copy for a shared route view. */
export interface SharedRouteCopyEntry {
  readonly title: string;
  readonly subtitle: string;
}

/** Lazy-loaded display copy for all 39 canonical OpenClient route views (`@openwebclient/app-kit/routing/copy`). */
export const SHARED_ROUTE_COPY: Readonly<Record<AppViewId, SharedRouteCopyEntry>> = Object.freeze({
  [APP_VIEW_ID.HOME]: { title: 'Featured Cinema', subtitle: 'Curated open-source & live streaming rails.' },
  [APP_VIEW_ID.BROWSE]: { title: 'Browse Full Catalog', subtitle: 'Filter titles by genre or benchmark virtualized rails.' },
  [APP_VIEW_ID.LIBRARIES]: { title: 'Media Libraries', subtitle: 'Browse libraries or start playback.' },
  [APP_VIEW_ID.LIBRARY]: { title: 'Library Collections', subtitle: 'Browse curated collections and multi-part series.' },
  [APP_VIEW_ID.DETAILS]: { title: 'Title Details', subtitle: 'Inspect synopsis, cast, seasons, and playback options.' },
  [APP_VIEW_ID.PLAYER]: { title: 'Adaptive Video Player', subtitle: 'Adaptive HLS, DASH, and MP4 playback with WebVTT/ASS captions.' },
  [APP_VIEW_ID.OPEN_MEDIA]: { title: 'Open Media', subtitle: 'Play local files or network HLS/DASH/MP4 streams natively.' },
  [APP_VIEW_ID.COMICS]: { title: 'Comics & Manga', subtitle: 'Browse open-source webcomics, Golden Age issues, and RTL manga series.' },
  [APP_VIEW_ID.READER]: { title: 'Reader', subtitle: 'Full-theater Viz-style comic and manga reader.' },
  [APP_VIEW_ID.LIVE_TV]: { title: 'Live TV & Broadcasts', subtitle: 'Tune 24/7 live HLS channels or import public M3U playlists.' },
  [APP_VIEW_ID.LIVE_COUNTDOWN]: { title: 'Live Countdown', subtitle: 'Upcoming live broadcast schedule and countdown.' },
  [APP_VIEW_ID.END_SLATE]: { title: 'Up Next', subtitle: 'Post-playback recommendations and auto-advance.' },
  [APP_VIEW_ID.SEARCH]: { title: 'Search Catalog', subtitle: 'Instant search across movies, series, live channels, and comics.' },
  [APP_VIEW_ID.CALENDAR]: { title: 'Release Calendar', subtitle: 'Upcoming episodes and broadcast schedule.' },
  [APP_VIEW_ID.LISTS]: { title: 'Custom Lists', subtitle: 'User-curated media lists and collections.' },
  [APP_VIEW_ID.WATCHLIST]: { title: 'My List', subtitle: 'Titles saved for quick playback appear here.' },
  [APP_VIEW_ID.HISTORY]: { title: 'Watch History', subtitle: 'Recently played titles and streams.' },
  [APP_VIEW_ID.COMMUNITY]: { title: 'Community & Trailers', subtitle: 'Trailer previews and viewer discussions.' },
  [APP_VIEW_ID.SYNCPLAY]: { title: 'SyncPlay Watch Party', subtitle: 'Synchronized group playback rooms.' },
  [APP_VIEW_ID.MUSIC]: { title: 'Music & Soundtracks', subtitle: 'Albums, tracklists, lyrics, and audio chapters.' },
  [APP_VIEW_ID.PHOTOS]: { title: 'Photo Gallery', subtitle: 'High-resolution studio key-frame stills.' },
  [APP_VIEW_ID.DOWNLOADS]: { title: 'Offline Downloads', subtitle: 'Manage cached offline media queue.' },
  [APP_VIEW_ID.CAST]: { title: 'Cast Targets', subtitle: 'Select remote casting devices and active sessions.' },
  [APP_VIEW_ID.PROFILES]: { title: 'Household Profiles', subtitle: 'Switch active viewer profiles without reloading.' },
  [APP_VIEW_ID.PROFILE_CUSTOMIZE]: { title: 'Customize Profile', subtitle: 'Edit profile avatar, display name, and preferences.' },
  [APP_VIEW_ID.SERVERS]: { title: 'Connect Media Server', subtitle: 'Manage saved Jellyfin, OTT, or LAN gateway servers.' },
  [APP_VIEW_ID.PLANS]: { title: 'Subscription Plans', subtitle: 'Compare tiers and manage OTT billing.' },
  [APP_VIEW_ID.SETTINGS]: { title: 'Playback & Device Settings', subtitle: 'Adjust language, captions, servers, and active DeviceContext.' },
  [APP_VIEW_ID.ADMIN]: { title: 'Server Admin Console', subtitle: 'Server health, hardware acceleration, and scheduled tasks.' },
  [APP_VIEW_ID.WIZARD]: { title: 'Server Setup Wizard', subtitle: 'Initial server configuration and library setup.' },
  [APP_VIEW_ID.METADATA]: { title: 'Metadata Editor', subtitle: 'Edit item title, overview, and rating metadata.' },
  [APP_VIEW_ID.AUTH]: { title: 'Sign In', subtitle: 'QuickConnect, password, or device-code authentication.' },
  [APP_VIEW_ID.MIGRATION]: { title: 'Account Migration', subtitle: 'Migrate guest watch state to a full account.' },
  [APP_VIEW_ID.SOFT_REGISTER]: { title: 'Create Account', subtitle: 'Save your progress with optional registration.' },
  [APP_VIEW_ID.TOS]: { title: 'Terms of Service', subtitle: 'Review and accept updated terms of service.' },
  [APP_VIEW_ID.FORCE_UPDATE]: { title: 'Update Required', subtitle: 'Client version update required to continue.' },
  [APP_VIEW_ID.SESSION_EXPIRED]: { title: 'Session Expired', subtitle: 'Re-authenticate to resume playback.' },
  [APP_VIEW_ID.ONBOARDING]: { title: 'Welcome to OpenClient', subtitle: 'First-run walkthrough and profile setup.' },
  [APP_VIEW_ID.ERROR]: { title: 'Error Recovery', subtitle: 'Diagnostic details and recovery actions.' },
});
