/** Canonical host attributes managed by `<sbc-devtools-overlay>`. */
export const DEVTOOLS_OVERLAY_ATTR = /*#__PURE__*/ Object.freeze({
  OPEN: 'open',
  COMPACT: 'compact',
} as const);

/** Union of canonical `<sbc-devtools-overlay>` host attribute names. */
export type DevToolsOverlayAttr = (typeof DEVTOOLS_OVERLAY_ATTR)[keyof typeof DEVTOOLS_OVERLAY_ATTR];

const DEVTOOLS_OVERLAY_ATTR_SET: ReadonlySet<string> = new Set(Object.values(DEVTOOLS_OVERLAY_ATTR));

/** Runtime type guard verifying whether an unknown value is a canonical `DevToolsOverlayAttr`. */
export const isDevToolsOverlayAttr = (value: unknown): value is DevToolsOverlayAttr =>
  typeof value === 'string' && DEVTOOLS_OVERLAY_ATTR_SET.has(value);
