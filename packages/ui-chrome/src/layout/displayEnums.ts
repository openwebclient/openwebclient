/** Canonical responsive layout modes derived from `(DeviceContext, ContainerDimensions)`. */
export const DISPLAY_LAYOUT_MODE = /*#__PURE__*/ Object.freeze({
  MOBILE_COMPACT: 'mobile-compact',
  MOBILE_LANDSCAPE: 'mobile-landscape',
  TABLET_SPLIT: 'tablet-split',
  DESKTOP_STANDARD: 'desktop-standard',
  DESKTOP_WIDE: 'desktop-wide',
  TV_COMPACT: 'tv-compact',
  TV_10FT: 'tv-10ft',
} as const);

/** Canonical responsive layout mode derived from `(DeviceContext, ContainerDimensions)`. */
export type DisplayLayoutMode = (typeof DISPLAY_LAYOUT_MODE)[keyof typeof DISPLAY_LAYOUT_MODE];

/** Canonical adaptive navigation chrome patterns paired with each Display Matrix mode. */
export const DISPLAY_NAV_CHROME = /*#__PURE__*/ Object.freeze({
  BOTTOM_BAR: 'bottom-bar',
  TOP_BAR_DRAWER: 'top-bar-drawer',
  TOP_BAR: 'top-bar',
  COLLAPSED_RAIL: 'collapsed-rail',
} as const);

/** Adaptive navigation chrome pattern paired with each Display Matrix mode. */
export type DisplayNavChrome = (typeof DISPLAY_NAV_CHROME)[keyof typeof DISPLAY_NAV_CHROME];

/** Canonical visual spacing density tiers applied across surfaces and rails. */
export const DISPLAY_DENSITY = /*#__PURE__*/ Object.freeze({
  COMPACT: 'compact',
  COMFORTABLE: 'comfortable',
  SPACIOUS: 'spacious',
} as const);

/** Visual spacing density applied across surfaces and rails. */
export type DisplayDensity = (typeof DISPLAY_DENSITY)[keyof typeof DISPLAY_DENSITY];

/** Canonical hero vertical proportion density tiers. */
export const DISPLAY_HERO_DENSITY = /*#__PURE__*/ Object.freeze({
  COMPACT: 'compact',
  STANDARD: 'standard',
  CINEMA: 'cinema',
} as const);

/** Hero vertical proportion density clamped automatically on short viewports. */
export type DisplayHeroDensity = (typeof DISPLAY_HERO_DENSITY)[keyof typeof DISPLAY_HERO_DENSITY];

/** Canonical structural orientation hints for diagrams and multi-stage visualizers. */
export const DISPLAY_DIAGRAM_MODE = /*#__PURE__*/ Object.freeze({
  STACKED: 'stacked',
  HORIZONTAL: 'horizontal',
} as const);

/** Structural orientation hint for diagrams and multi-stage visualizers. */
export type DisplayDiagramMode = (typeof DISPLAY_DIAGRAM_MODE)[keyof typeof DISPLAY_DIAGRAM_MODE];

/** Canonical provenance sources for active layout overrides when `strictBinding` is unlocked. */
export const DISPLAY_OVERRIDE_SOURCE = /*#__PURE__*/ Object.freeze({
  API: 'api',
  SCALE: 'scale',
  QUERY: 'query',
  NONE: 'none',
} as const);

/** Provenance of the active layout override when `strictBinding` is unlocked. */
export type DisplayOverrideSource = (typeof DISPLAY_OVERRIDE_SOURCE)[keyof typeof DISPLAY_OVERRIDE_SOURCE];

/** Canonical auto-resolution sentinel for layout query overrides (`?layout=auto`). */
export const DISPLAY_LAYOUT_QUERY_MODE = /*#__PURE__*/ Object.freeze({
  AUTO: 'auto',
} as const);

/** Union of canonical `DisplayLayoutQueryMode` sentinel values. */
export type DisplayLayoutQueryMode = (typeof DISPLAY_LAYOUT_QUERY_MODE)[keyof typeof DISPLAY_LAYOUT_QUERY_MODE];

const DISPLAY_LAYOUT_QUERY_MODE_SET: ReadonlySet<string> = new Set(Object.values(DISPLAY_LAYOUT_QUERY_MODE));

/** Runtime type guard verifying whether an unknown value is a canonical `DisplayLayoutQueryMode`. */
export const isDisplayLayoutQueryMode = (value: unknown): value is DisplayLayoutQueryMode =>
  typeof value === 'string' && DISPLAY_LAYOUT_QUERY_MODE_SET.has(value);
