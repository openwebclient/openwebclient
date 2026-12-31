/** Canonical 13 core view identifier constants. */
export const CORE_VIEW_ID = /*#__PURE__*/ Object.freeze({
  HOME: 'home',
  BROWSE: 'browse',
  LIBRARY: 'library',
  DETAILS: 'details',
  PLAYER: 'player',
  LIVE_TV: 'live-tv',
  COMICS: 'comics',
  READER: 'reader',
  WATCHLIST: 'watchlist',
  OPEN_MEDIA: 'open-media',
  SEARCH: 'search',
  PROFILES: 'profiles',
  SETTINGS: 'settings',
} as const);

/** Canonical 26 extended view identifier constants. */
export const EXTENDED_VIEW_ID = /*#__PURE__*/ Object.freeze({
  LIBRARIES: 'libraries',
  MUSIC: 'music',
  PHOTOS: 'photos',
  DOWNLOADS: 'downloads',
  HISTORY: 'history',
  LISTS: 'lists',
  CALENDAR: 'calendar',
  CAST: 'cast',
  COMMUNITY: 'community',
  SYNCPLAY: 'syncplay',
  LIVE_COUNTDOWN: 'live-countdown',
  END_SLATE: 'end-slate',
  AUTH: 'auth',
  PROFILE_CUSTOMIZE: 'profile-customize',
  PLANS: 'plans',
  ONBOARDING: 'onboarding',
  MIGRATION: 'migration',
  SOFT_REGISTER: 'soft-register',
  TOS: 'tos',
  SERVERS: 'servers',
  ADMIN: 'admin',
  WIZARD: 'wizard',
  METADATA: 'metadata',
  FORCE_UPDATE: 'force-update',
  SESSION_EXPIRED: 'session-expired',
  ERROR: 'error',
} as const);

/** Canonical 39-route view identifier constants composed from `CORE_VIEW_ID` and `EXTENDED_VIEW_ID`. */
export const APP_VIEW_ID = /*#__PURE__*/ Object.freeze({
  ...CORE_VIEW_ID,
  ...EXTENDED_VIEW_ID,
} as const);

/** Canonical core shared route view identifiers. */
export type CoreAppViewId = (typeof CORE_VIEW_ID)[keyof typeof CORE_VIEW_ID];

/** Extended shared route view identifiers. */
export type ExtendedAppViewId = (typeof EXTENDED_VIEW_ID)[keyof typeof EXTENDED_VIEW_ID];

/** Canonical union of all 39 shared OpenClient application route view identifiers. */
export type AppViewId = CoreAppViewId | ExtendedAppViewId;

/** Mapped constant dictionary type for `APP_VIEW_ID`. */
export type AppViewIdMap = typeof APP_VIEW_ID;

const APP_VIEW_ID_VALUES: ReadonlySet<string> = new Set(Object.values(APP_VIEW_ID));

/** Runtime type guard checking whether a value is a canonical `AppViewId`. */
export const isAppViewId = (value: unknown): value is AppViewId =>
  typeof value === 'string' && APP_VIEW_ID_VALUES.has(value);
