export { SBC_BREAKPOINTS, SBC_Z_INDEX } from './layoutConstants.ts';

/** Canonical `data-*` attribute names stamped on OpenClient roots, shells, and controls. */
export const SBC_DATA_ATTRS = /*#__PURE__*/ Object.freeze({
  THEME: 'data-theme',
  BRAND_THEME: 'data-sbc-theme',
  BRAND_MOTIF: 'data-sbc-motif',
  LAYOUT_MODE: 'data-layout-mode',
  LAYOUT_VARIANT: 'data-layout-variant',
  NAV_CHROME: 'data-nav-chrome',
  NAV_LAYOUT: 'data-nav-layout',
  NAV_PATH: 'data-nav-path',
  DENSITY: 'data-density',
  HERO_DENSITY: 'data-hero-density',
  LAYOUT_STRICT: 'data-layout-strict',
  LAYOUT_OVERRIDE: 'data-layout-override',
  LAYOUT_SCALE: 'data-layout-scale',
  DOGFOOD_PREVIEW: 'data-dogfood-preview',
  BOOT_SHELL: 'data-boot-shell',
  FOCUSABLE: 'data-focusable',
  IDLE_LABEL: 'data-sbc-idle-label',
} as const);

/** Canonical `<slot name="...">` identifiers exposed by `<sbc-settings-router>`. */
export const SETTINGS_SLOTS = /*#__PURE__*/ Object.freeze({
  APPEARANCE: 'appearance',
  SERVERS: 'servers',
  SUBTITLES: 'subtitles',
} as const);

/** Union of canonical `<sbc-settings-router>` slot names. */
export type SettingsSlotName = (typeof SETTINGS_SLOTS)[keyof typeof SETTINGS_SLOTS];
