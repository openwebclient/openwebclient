/** Canonical responsive viewport width breakpoints (in CSS pixels). */
export const SBC_BREAKPOINTS = /*#__PURE__*/ Object.freeze({
  MOBILE_SM: 560,
  MOBILE: 620,
  COMPACT: 640,
  TABLET_SM: 767,
  TABLET: 780,
  DESKTOP: 1024,
  WIDE: 1440,
} as const);

/**
 * Canonical layered z-index scale replacing arbitrary `9990`/`10000`/`10001` magic numbers.
 * Ordered strictly from base content (`1`) up to top-layer skip links (`80`).
 */
export const SBC_Z_INDEX = /*#__PURE__*/ Object.freeze({
  BASE: 1,
  CARD_HOVER: 2,
  HOME_RAILS: 4,
  RATING_BUG: 5,
  HUD: 7,
  TOAST: 8,
  FLOATING: 9,
  SETTINGS_MENU: 10,
  MODAL: 12,
  TOUR_SLOT: 25,
  NAV_BAR: 40,
  DRAWER_BACKDROP: 50,
  DRAWER: 55,
  DEVTOOLS_DOCK: 60,
  OVERLAY_BACKDROP: 70,
  MODAL_BACKDROP: 72,
  OVERLAY_PANEL: 75,
  MODAL_PANEL: 76,
  SKIP_LINK: 80,
} as const);
