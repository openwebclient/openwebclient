import {
  COMPONENT_GROUP_ID,
  ROUTE_LAYOUT_VARIANT,
  ROUTE_MOUNT_POLICY,
  ROUTE_TIER,
} from './enums.ts';
import { DEFAULT_ROUTE_LABELS } from './labels/routeLabels.ts';
import { ROUTE_PATH } from './routePaths.ts';
import { defineRoute } from './routeSlice.ts';
import { APP_VIEW_ID } from './viewIds.ts';

const { CORE, EXTENDED } = ROUTE_TIER;
const { CINEMA_BLEED, CATALOG_GRID, THEATER, UTILITY } = ROUTE_LAYOUT_VARIANT;
const { REPLACE, MANAGED_SLOT } = ROUTE_MOUNT_POLICY;
const { SHELL, DISCOVERY, PLAYER, ACCOUNT, LIVE, BOOKS, MUSIC, ADMIN } = COMPONENT_GROUP_ID;

/** Canonical 13 core route slices shared across OpenClient workbench and composer apps. */
export const CORE_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  defineRoute({ id: APP_VIEW_ID.HOME, tier: CORE, paths: [ROUTE_PATH.HOME], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.HOME], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CINEMA_BLEED, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.BROWSE, tier: CORE, paths: [ROUTE_PATH.BROWSE], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.BROWSE], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.LIBRARY, tier: CORE, paths: [ROUTE_PATH.LIBRARY_BY_ID, ROUTE_PATH.LIBRARY_BY_CATEGORY], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.LIBRARY], navGroup: ROUTE_PATH.BROWSE, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.DETAILS, tier: CORE, paths: [ROUTE_PATH.DETAILS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.DETAILS], navGroup: ROUTE_PATH.BROWSE, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.PLAYER, tier: CORE, paths: [ROUTE_PATH.PLAYER, ROUTE_PATH.PLAYER_BY_ID, ROUTE_PATH.WATCH_BY_ID], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.PLAYER], navGroup: ROUTE_PATH.PLAYER, componentGroups: [SHELL, PLAYER], layoutVariant: THEATER, mountPolicy: MANAGED_SLOT, needsPlaybackEngine: true }),
  defineRoute({ id: APP_VIEW_ID.LIVE_TV, tier: CORE, paths: [ROUTE_PATH.LIVE_TV], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.LIVE_TV], navGroup: null, componentGroups: [SHELL, PLAYER, LIVE], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: true }),
  defineRoute({ id: APP_VIEW_ID.COMICS, tier: CORE, paths: [ROUTE_PATH.COMICS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.COMICS], navGroup: null, componentGroups: [SHELL, BOOKS], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.READER, tier: CORE, paths: [ROUTE_PATH.READER, ROUTE_PATH.READER_BY_ID], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.READER], navGroup: ROUTE_PATH.COMICS, componentGroups: [SHELL, BOOKS], layoutVariant: THEATER, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.WATCHLIST, tier: CORE, paths: [ROUTE_PATH.WATCHLIST], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.WATCHLIST], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.OPEN_MEDIA, tier: CORE, paths: [ROUTE_PATH.OPEN_MEDIA], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.OPEN_MEDIA], navGroup: null, componentGroups: [SHELL, PLAYER], layoutVariant: UTILITY, mountPolicy: MANAGED_SLOT, needsPlaybackEngine: true }),
  defineRoute({ id: APP_VIEW_ID.SEARCH, tier: CORE, paths: [ROUTE_PATH.SEARCH], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.SEARCH], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.PROFILES, tier: CORE, paths: [ROUTE_PATH.PROFILES], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.PROFILES], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.SETTINGS, tier: CORE, paths: [ROUTE_PATH.SETTINGS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.SETTINGS], navGroup: null, componentGroups: [SHELL, ACCOUNT, PLAYER], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
] as const);

/** Canonical 26 extended route slices lifted from composer applications. */
export const EXTENDED_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  defineRoute({ id: APP_VIEW_ID.LIBRARIES, tier: EXTENDED, paths: [ROUTE_PATH.LIBRARIES], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.LIBRARIES], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.MUSIC, tier: EXTENDED, paths: [ROUTE_PATH.MUSIC], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.MUSIC], navGroup: null, componentGroups: [SHELL, MUSIC], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.PHOTOS, tier: EXTENDED, paths: [ROUTE_PATH.PHOTOS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.PHOTOS], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.DOWNLOADS, tier: EXTENDED, paths: [ROUTE_PATH.DOWNLOADS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.DOWNLOADS], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.HISTORY, tier: EXTENDED, paths: [ROUTE_PATH.HISTORY], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.HISTORY], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.LISTS, tier: EXTENDED, paths: [ROUTE_PATH.LISTS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.LISTS], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.CALENDAR, tier: EXTENDED, paths: [ROUTE_PATH.CALENDAR], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.CALENDAR], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.CAST, tier: EXTENDED, paths: [ROUTE_PATH.CAST], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.CAST], navGroup: null, componentGroups: [SHELL, PLAYER], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.COMMUNITY, tier: EXTENDED, paths: [ROUTE_PATH.COMMUNITY], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.COMMUNITY], navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.SYNCPLAY, tier: EXTENDED, paths: [ROUTE_PATH.SYNCPLAY], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.SYNCPLAY], navGroup: null, componentGroups: [SHELL, LIVE], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.LIVE_COUNTDOWN, tier: EXTENDED, paths: [ROUTE_PATH.LIVE_COUNTDOWN], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.LIVE_COUNTDOWN], navGroup: null, componentGroups: [SHELL, LIVE], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.END_SLATE, tier: EXTENDED, paths: [ROUTE_PATH.END_SLATE], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.END_SLATE], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.AUTH, tier: EXTENDED, paths: [ROUTE_PATH.AUTH], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.AUTH], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.PROFILE_CUSTOMIZE, tier: EXTENDED, paths: [ROUTE_PATH.PROFILE_CUSTOMIZE], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.PROFILE_CUSTOMIZE], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.PLANS, tier: EXTENDED, paths: [ROUTE_PATH.PLANS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.PLANS], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.ONBOARDING, tier: EXTENDED, paths: [ROUTE_PATH.ONBOARDING], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.ONBOARDING], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.MIGRATION, tier: EXTENDED, paths: [ROUTE_PATH.MIGRATION], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.MIGRATION], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.SOFT_REGISTER, tier: EXTENDED, paths: [ROUTE_PATH.SOFT_REGISTER], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.SOFT_REGISTER], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.TOS, tier: EXTENDED, paths: [ROUTE_PATH.TOS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.TOS], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.SERVERS, tier: EXTENDED, paths: [ROUTE_PATH.SERVERS], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.SERVERS], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.ADMIN, tier: EXTENDED, paths: [ROUTE_PATH.ADMIN], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.ADMIN], navGroup: null, componentGroups: [SHELL, ADMIN], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.WIZARD, tier: EXTENDED, paths: [ROUTE_PATH.WIZARD], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.WIZARD], navGroup: null, componentGroups: [SHELL, ADMIN], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.METADATA, tier: EXTENDED, paths: [ROUTE_PATH.METADATA], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.METADATA], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.FORCE_UPDATE, tier: EXTENDED, paths: [ROUTE_PATH.FORCE_UPDATE], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.FORCE_UPDATE], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.SESSION_EXPIRED, tier: EXTENDED, paths: [ROUTE_PATH.SESSION_EXPIRED], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.SESSION_EXPIRED], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: APP_VIEW_ID.ERROR, tier: EXTENDED, paths: [ROUTE_PATH.ERROR], label: DEFAULT_ROUTE_LABELS[APP_VIEW_ID.ERROR], navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
] as const);

/** All 39 canonical OpenClient route slices. */
export const ALL_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  ...CORE_ROUTE_SLICES,
  ...EXTENDED_ROUTE_SLICES,
] as const);
