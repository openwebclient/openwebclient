/** Canonical UI copy keys for `<sbc-side-nav>` navigation items, ARIA labels, and utility menus. */
export const NAV_LABEL_KEY = /*#__PURE__*/ Object.freeze({
  HOME: 'home',
  BROWSE: 'browse',
  OPEN_MEDIA: 'open-media',
  SEARCH: 'search',
  WATCHLIST: 'watchlist',
  SETTINGS: 'settings',
  MENU: 'menu',
  MORE: 'more',
  PRIMARY_NAV_ARIA: 'primary-nav-aria',
  OPEN_MENU_ARIA: 'open-menu-aria',
  CLOSE_MENU_ARIA: 'close-menu-aria',
  UTILITY_ARIA: 'utility-aria',
  UTILITY_TITLE: 'utility-title',
  UTILITY_LAB: 'utility-lab',
  THEME_TO_DARK: 'theme-to-dark',
  THEME_TO_LIGHT: 'theme-to-light',
  LAYOUT_INSPECTOR: 'layout-inspector',
  DEVELOPER_TOOLS: 'developer-tools',
  PROFILE_ARIA_PREFIX: 'profile-aria-prefix',
} as const);

/** Union of all canonical `<sbc-side-nav>` copy keys. */
export type NavLabelKey = (typeof NAV_LABEL_KEY)[keyof typeof NAV_LABEL_KEY];

const NAV_LABEL_KEY_SET: ReadonlySet<string> = new Set(Object.values(NAV_LABEL_KEY));

/** Runtime type guard verifying whether a value is a canonical `NavLabelKey`. */
export const isNavLabelKey = (value: unknown): value is NavLabelKey =>
  typeof value === 'string' && NAV_LABEL_KEY_SET.has(value);

/** Optional translator callback used to override default `<sbc-side-nav>` labels. */
export type NavLabelTranslator = (key: NavLabelKey) => string | undefined;

/** Default human-readable UI copy for `<sbc-side-nav>` keyed by `NavLabelKey`. */
export const DEFAULT_NAV_LABELS: Readonly<Record<NavLabelKey, string>> = /*#__PURE__*/ Object.freeze({
  home: 'Home',
  browse: 'Browse',
  'open-media': 'Open Media',
  search: 'Search',
  watchlist: 'Watchlist',
  settings: 'Settings',
  menu: 'Menu',
  more: 'More',
  'primary-nav-aria': 'Primary Navigation',
  'open-menu-aria': 'Open navigation menu',
  'close-menu-aria': 'Close navigation menu',
  'utility-aria': 'Appearance and Developer Tools',
  'utility-title': 'Theme, Layout Inspector & DevTools',
  'utility-lab': 'Lab',
  'theme-to-dark': 'Switch to Dark Theme',
  'theme-to-light': 'Switch to Light Theme',
  'layout-inspector': 'Layout Inspector',
  'developer-tools': 'Developer Tools (Shift+D)',
  'profile-aria-prefix': 'Profile:',
});

/** Resolves a `<sbc-side-nav>` label via optional translator `t`, falling back to `DEFAULT_NAV_LABELS`. */
export const resolveNavLabel = (key: NavLabelKey, t?: NavLabelTranslator): string =>
  t?.(key) ?? DEFAULT_NAV_LABELS[key];
