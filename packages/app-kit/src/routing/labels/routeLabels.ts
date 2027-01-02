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
  [APP_VIEW_ID.HOME]: 'Home',
  [APP_VIEW_ID.BROWSE]: 'Browse',
  [APP_VIEW_ID.LIBRARY]: 'Library',
  [APP_VIEW_ID.DETAILS]: 'Details',
  [APP_VIEW_ID.PLAYER]: 'Video Player',
  [APP_VIEW_ID.LIVE_TV]: 'Live TV',
  [APP_VIEW_ID.COMICS]: 'Comics & Manga',
  [APP_VIEW_ID.READER]: 'Reader',
  [APP_VIEW_ID.WATCHLIST]: 'My List',
  [APP_VIEW_ID.OPEN_MEDIA]: 'Open Media',
  [APP_VIEW_ID.SEARCH]: 'Search',
  [APP_VIEW_ID.PROFILES]: 'Profiles',
  [APP_VIEW_ID.SETTINGS]: 'Settings',
  [APP_VIEW_ID.LIBRARIES]: 'Libraries',
  [APP_VIEW_ID.MUSIC]: 'Music',
  [APP_VIEW_ID.PHOTOS]: 'Photos',
  [APP_VIEW_ID.DOWNLOADS]: 'Downloads',
  [APP_VIEW_ID.HISTORY]: 'History',
  [APP_VIEW_ID.LISTS]: 'Custom Lists',
  [APP_VIEW_ID.CALENDAR]: 'Calendar',
  [APP_VIEW_ID.CAST]: 'Cast',
  [APP_VIEW_ID.COMMUNITY]: 'Community',
  [APP_VIEW_ID.SYNCPLAY]: 'SyncPlay',
  [APP_VIEW_ID.LIVE_COUNTDOWN]: 'Live Countdown',
  [APP_VIEW_ID.END_SLATE]: 'Up Next',
  [APP_VIEW_ID.AUTH]: 'Sign In',
  [APP_VIEW_ID.PROFILE_CUSTOMIZE]: 'Customize Profile',
  [APP_VIEW_ID.PLANS]: 'Plans',
  [APP_VIEW_ID.ONBOARDING]: 'Onboarding',
  [APP_VIEW_ID.MIGRATION]: 'Migration',
  [APP_VIEW_ID.SOFT_REGISTER]: 'Register',
  [APP_VIEW_ID.TOS]: 'Terms of Service',
  [APP_VIEW_ID.SERVERS]: 'Servers',
  [APP_VIEW_ID.ADMIN]: 'Admin',
  [APP_VIEW_ID.WIZARD]: 'Setup Wizard',
  [APP_VIEW_ID.METADATA]: 'Metadata',
  [APP_VIEW_ID.FORCE_UPDATE]: 'Update Required',
  [APP_VIEW_ID.SESSION_EXPIRED]: 'Session Expired',
  [APP_VIEW_ID.ERROR]: 'Error',
});

/** Resolves a route label via optional translator `t`, falling back to `DEFAULT_ROUTE_LABELS`. */
export const resolveRouteLabel = (key: RouteLabelKey, t?: RouteLabelTranslator): string =>
  t?.(key) ?? DEFAULT_ROUTE_LABELS[key];
