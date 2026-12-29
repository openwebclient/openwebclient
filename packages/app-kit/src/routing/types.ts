/** Canonical shared route view identifiers across OpenClient workbench and composer apps. */
export type CoreAppViewId =
  | 'home'
  | 'browse'
  | 'library'
  | 'details'
  | 'player'
  | 'live-tv'
  | 'comics'
  | 'reader'
  | 'watchlist'
  | 'open-media'
  | 'search'
  | 'profiles'
  | 'settings';

/** Extended shared route view identifiers lifted from composer applications. */
export type ExtendedAppViewId =
  | 'libraries'
  | 'music'
  | 'photos'
  | 'downloads'
  | 'history'
  | 'lists'
  | 'calendar'
  | 'cast'
  | 'community'
  | 'syncplay'
  | 'live-countdown'
  | 'end-slate'
  | 'auth'
  | 'profile-customize'
  | 'plans'
  | 'onboarding'
  | 'migration'
  | 'soft-register'
  | 'tos'
  | 'servers'
  | 'admin'
  | 'wizard'
  | 'metadata'
  | 'force-update'
  | 'session-expired'
  | 'error';

/** Full union of all 39 shared OpenClient application route view identifiers. */
export type SharedAppViewId = CoreAppViewId | ExtendedAppViewId;

/** Route metadata entry pairing a URL pattern with its view ID and optional label. */
export interface AppRouteMeta<TView extends string = string> {
  readonly path: string;
  readonly view: TView;
  readonly label?: string;
}

/** Resolved route match containing the canonical route entry and decoded path params. */
export interface AppRouteMatch<TRoute extends AppRouteMeta = AppRouteMeta> {
  readonly matched: TRoute;
  readonly params: Readonly<Record<string, string>>;
}

/** Primary navigation destination rendered inside `<sbc-side-nav>`. */
export interface AppNavItem {
  readonly path: string;
  readonly label: string;
}

/** Capability flags controlling conditional navigation items. */
export interface AppNavCapabilityFlags {
  readonly multiLibrary?: boolean;
  readonly liveTvEpg?: boolean;
  readonly serverAdmin?: boolean;
}

/** Options for building capability-driven primary navigation items. */
export interface BuildAppNavItemsOptions {
  readonly capabilities?: AppNavCapabilityFlags;
  readonly labels?: Readonly<Record<string, string>>;
  readonly includeLibraries?: boolean;
  readonly includeLiveTv?: boolean;
  readonly includeComics?: boolean;
  readonly includePlayer?: boolean;
  readonly includeServers?: boolean;
  readonly includeAuth?: boolean;
  readonly includeAdminOrPlans?: boolean;
  readonly extraItems?: ReadonlyArray<AppNavItem>;
}
