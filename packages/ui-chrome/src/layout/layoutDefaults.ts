/** Canonical layout sweep and display scale defaults for `@openwebclient/ui-chrome`. */
export const LAYOUT_DEFAULTS = /*#__PURE__*/ Object.freeze({
  sweepSteps: 11,
  scaleRange: Object.freeze({ minWidth: 320, maxWidth: 1920 }),
} as const);

/** Shape of `LAYOUT_DEFAULTS`. */
export type LayoutDefaults = typeof LAYOUT_DEFAULTS;
