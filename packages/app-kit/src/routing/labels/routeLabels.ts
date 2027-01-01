import type { AppViewId } from '../types.ts';
import { APP_VIEW_ID, isAppViewId } from '../viewIds.ts';

/** Canonical label keys for all 39 OpenClient application routes. */
export const ROUTE_LABEL_KEY = APP_VIEW_ID;

/** Union of all canonical route label keys. */
export type RouteLabelKey = AppViewId;

/** Runtime type guard verifying whether a value is a canonical `RouteLabelKey`. */
export const isRouteLabelKey = (value: unknown): value is RouteLabelKey => isAppViewId(value);

/** Optional translator callback used to override default route labels. */
export type RouteLabelTranslator = (key: RouteLabelKey) => string | undefined;

/** Default human-readable route labels keyed by `RouteLabelKey`. */
export const DEFAULT_ROUTE_LABELS: Readonly<Record<RouteLabelKey, string>> = /*#__PURE__*/ Object.freeze({
  home: 'Home',
  browse: 'Browse',
  library: 'Library',
  details: 'Details',
  player: 'Video Player',
  'live-tv': 'Live TV',
  comics: 'Comics & Manga',
  reader: 'Reader',
  watchlist: 'My List',
  'open-media': 'Open Media',
  search: 'Search',
  profiles: 'Profiles',
  settings: 'Settings',
  libraries: 'Libraries',
  music: 'Music',
  photos: 'Photos',
  downloads: 'Downloads',
  history: 'History',
  lists: 'Custom Lists',
  calendar: 'Calendar',
  cast: 'Cast',
  community: 'Community',
  syncplay: 'SyncPlay',
  'live-countdown': 'Live Countdown',
  'end-slate': 'Up Next',
  auth: 'Sign In',
  'profile-customize': 'Customize Profile',
  plans: 'Plans',
  onboarding: 'Onboarding',
  migration: 'Migration',
  'soft-register': 'Register',
  tos: 'Terms of Service',
  servers: 'Servers',
  admin: 'Admin',
  wizard: 'Setup Wizard',
  metadata: 'Metadata',
  'force-update': 'Update Required',
  'session-expired': 'Session Expired',
  error: 'Error',
});

/** Resolves a route label via optional translator `t`, falling back to `DEFAULT_ROUTE_LABELS`. */
export const resolveRouteLabel = (key: RouteLabelKey, t?: RouteLabelTranslator): string =>
  t?.(key) ?? DEFAULT_ROUTE_LABELS[key];
