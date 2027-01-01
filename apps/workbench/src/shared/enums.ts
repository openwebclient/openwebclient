/** Closed-world layout modes supported by the Workbench DevTools and display bridge. */
export const WORKBENCH_LAYOUT_MODE = /*#__PURE__*/ Object.freeze({
  DESKTOP: 'desktop',
  TABLET: 'tablet',
  MOBILE: 'mobile',
  TV: 'tv',
} as const);

/** Union of all canonical Workbench layout modes. */
export type WorkbenchLayoutMode = (typeof WORKBENCH_LAYOUT_MODE)[keyof typeof WORKBENCH_LAYOUT_MODE];

const WORKBENCH_LAYOUT_MODE_SET: ReadonlySet<string> = new Set<string>(Object.values(WORKBENCH_LAYOUT_MODE));

/** Runtime type guard for `WorkbenchLayoutMode`. */
export const isWorkbenchLayoutMode = (value: unknown): value is WorkbenchLayoutMode =>
  typeof value === 'string' && WORKBENCH_LAYOUT_MODE_SET.has(value);

/** Closed-world display theme modes supported by the Workbench shell. */
export const WORKBENCH_THEME_MODE = /*#__PURE__*/ Object.freeze({
  LIGHT: 'light',
  DARK: 'dark',
} as const);

/** Union of all canonical Workbench display theme modes. */
export type WorkbenchThemeMode = (typeof WORKBENCH_THEME_MODE)[keyof typeof WORKBENCH_THEME_MODE];

const WORKBENCH_THEME_MODE_SET: ReadonlySet<string> = new Set<string>(Object.values(WORKBENCH_THEME_MODE));

/** Runtime type guard for `WorkbenchThemeMode`. */
export const isWorkbenchThemeMode = (value: unknown): value is WorkbenchThemeMode =>
  typeof value === 'string' && WORKBENCH_THEME_MODE_SET.has(value);

/** Closed-world UI origins that can toggle an item in the Workbench watchlist. */
export const WATCHLIST_ACTION_SOURCE = /*#__PURE__*/ Object.freeze({
  HERO: 'hero',
  DETAILS: 'details',
} as const);

/** Union of all canonical watchlist toggle origins. */
export type WatchlistActionSource = (typeof WATCHLIST_ACTION_SOURCE)[keyof typeof WATCHLIST_ACTION_SOURCE];

const WATCHLIST_ACTION_SOURCE_SET: ReadonlySet<string> = new Set<string>(Object.values(WATCHLIST_ACTION_SOURCE));

/** Runtime type guard for `WatchlistActionSource`. */
export const isWatchlistActionSource = (value: unknown): value is WatchlistActionSource =>
  typeof value === 'string' && WATCHLIST_ACTION_SOURCE_SET.has(value);

/** Closed-world backend flavors supported by the Workbench server switcher. */
export const WORKBENCH_BACKEND_FLAVOR = /*#__PURE__*/ Object.freeze({
  JELLYFIN: 'jellyfin',
  OTT: 'ott',
} as const);

/** Union of all canonical Workbench backend flavors. */
export type WorkbenchBackendFlavor = (typeof WORKBENCH_BACKEND_FLAVOR)[keyof typeof WORKBENCH_BACKEND_FLAVOR];

const WORKBENCH_BACKEND_FLAVOR_SET: ReadonlySet<string> = new Set<string>(Object.values(WORKBENCH_BACKEND_FLAVOR));

/** Runtime type guard for `WorkbenchBackendFlavor`. */
export const isWorkbenchBackendFlavor = (value: unknown): value is WorkbenchBackendFlavor =>
  typeof value === 'string' && WORKBENCH_BACKEND_FLAVOR_SET.has(value);

/** Closed-world utility actions dispatched from the Workbench navigation shell. */
export const WORKBENCH_UTILITY_ACTION = /*#__PURE__*/ Object.freeze({
  TOGGLE_THEME: 'toggle-theme',
  TOGGLE_INSPECTOR: 'toggle-inspector',
  TOGGLE_DEVTOOLS: 'toggle-devtools',
} as const);

/** Union of all canonical Workbench shell utility actions. */
export type WorkbenchUtilityAction = (typeof WORKBENCH_UTILITY_ACTION)[keyof typeof WORKBENCH_UTILITY_ACTION];

const WORKBENCH_UTILITY_ACTION_SET: ReadonlySet<string> = new Set<string>(Object.values(WORKBENCH_UTILITY_ACTION));

/** Runtime type guard for `WorkbenchUtilityAction`. */
export const isWorkbenchUtilityAction = (value: unknown): value is WorkbenchUtilityAction =>
  typeof value === 'string' && WORKBENCH_UTILITY_ACTION_SET.has(value);

/** Closed-world quest step identifiers in the Workbench Guided Walkthrough. */
export const GUIDED_TOUR_STEP_ID = /*#__PURE__*/ Object.freeze({
  PLAYER: 'player',
  LAYOUT: 'layout',
  ROLE: 'role',
} as const);

/** Stable identifier for each quest step in the Workbench Guided Walkthrough. */
export type GuidedTourStepId = (typeof GUIDED_TOUR_STEP_ID)[keyof typeof GUIDED_TOUR_STEP_ID];

const GUIDED_TOUR_STEP_ID_SET: ReadonlySet<string> = new Set<string>(Object.values(GUIDED_TOUR_STEP_ID));

/** Runtime type guard for `GuidedTourStepId`. */
export const isGuidedTourStepId = (value: unknown): value is GuidedTourStepId =>
  typeof value === 'string' && GUIDED_TOUR_STEP_ID_SET.has(value);
