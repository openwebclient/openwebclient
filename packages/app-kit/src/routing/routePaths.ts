import { CORE_GATE_ROUTE_PATH } from '@openwebclient/data-types/account';

/** Canonical URL path pattern constants for all 39 OpenClient application routes. */
export const ROUTE_PATH = /*#__PURE__*/ Object.freeze({
  HOME: '/',
  BROWSE: '/browse',
  LIBRARY_BY_ID: '/library/:id',
  LIBRARY_BY_CATEGORY: '/library/:category',
  DETAILS: '/details/:id',
  PLAYER: '/player',
  PLAYER_BY_ID: '/player/:id',
  WATCH_BY_ID: '/watch/:id',
  LIVE_TV: '/live-tv',
  COMICS: '/comics',
  READER: '/reader',
  READER_BY_ID: '/reader/:id',
  WATCHLIST: '/watchlist',
  OPEN_MEDIA: '/open-media',
  SEARCH: '/search',
  PROFILES: CORE_GATE_ROUTE_PATH.PROFILES,
  SETTINGS: '/settings',
  LIBRARIES: '/libraries',
  MUSIC: '/music',
  PHOTOS: '/photos',
  DOWNLOADS: '/downloads',
  HISTORY: '/history',
  LISTS: '/lists',
  CALENDAR: '/calendar',
  CAST: '/cast',
  COMMUNITY: '/community/:id',
  SYNCPLAY: '/syncplay',
  LIVE_COUNTDOWN: '/live-countdown/:id',
  END_SLATE: '/end-slate',
  AUTH: CORE_GATE_ROUTE_PATH.AUTH,
  PROFILE_CUSTOMIZE: '/profile-customize',
  PLANS: '/plans',
  ONBOARDING: CORE_GATE_ROUTE_PATH.ONBOARDING,
  MIGRATION: '/migration',
  SOFT_REGISTER: '/soft-register',
  TOS: CORE_GATE_ROUTE_PATH.TOS,
  SERVERS: '/servers',
  ADMIN: '/admin',
  WIZARD: '/wizard',
  METADATA: '/metadata/:id',
  FORCE_UPDATE: CORE_GATE_ROUTE_PATH.FORCE_UPDATE,
  SESSION_EXPIRED: CORE_GATE_ROUTE_PATH.SESSION_EXPIRED,
  ERROR: CORE_GATE_ROUTE_PATH.ERROR,
} as const);

/** Union of all canonical OpenClient route path patterns. */
export type RoutePath = (typeof ROUTE_PATH)[keyof typeof ROUTE_PATH];

const ROUTE_PATH_VALUES: ReadonlySet<string> = new Set(Object.values(ROUTE_PATH));

/** Runtime type guard checking whether a value is a canonical `RoutePath`. */
export const isRoutePath = (value: unknown): value is RoutePath =>
  typeof value === 'string' && ROUTE_PATH_VALUES.has(value);
