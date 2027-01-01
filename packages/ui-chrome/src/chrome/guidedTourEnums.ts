/** Canonical DOM and ARIA attributes managed by `<sbc-guided-tour>`. */
export const GUIDED_TOUR_DOM_ATTR = /*#__PURE__*/ Object.freeze({
  ARIA_DISABLED: 'aria-disabled',
  DISABLED: 'disabled',
  DATA_STEP_DONE: 'data-step-done',
} as const);

/** Union of canonical `<sbc-guided-tour>` DOM and ARIA attribute names. */
export type GuidedTourDomAttr = (typeof GUIDED_TOUR_DOM_ATTR)[keyof typeof GUIDED_TOUR_DOM_ATTR];

const GUIDED_TOUR_DOM_ATTR_SET: ReadonlySet<string> = new Set(Object.values(GUIDED_TOUR_DOM_ATTR));

/** Runtime type guard verifying whether an unknown value is a canonical `GuidedTourDomAttr`. */
export const isGuidedTourDomAttr = (value: unknown): value is GuidedTourDomAttr =>
  typeof value === 'string' && GUIDED_TOUR_DOM_ATTR_SET.has(value);
