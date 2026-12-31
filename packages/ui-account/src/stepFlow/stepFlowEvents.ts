/** Canonical frozen event names emitted by `<sbc-step-flow-modal>`. */
export const STEP_FLOW_EVENT = /*#__PURE__*/ Object.freeze({
  OPEN: 'sbc-step-flow-open',
  CLOSE: 'sbc-step-flow-close',
  COMPLETE: 'sbc-step-flow-complete',
} as const);

/** Union of canonical `<sbc-step-flow-modal>` event names. */
export type StepFlowEventName = (typeof STEP_FLOW_EVENT)[keyof typeof STEP_FLOW_EVENT];

/** Ordered canonical `<sbc-step-flow-modal>` event names for runtime guards and validation. */
export const STEP_FLOW_EVENT_NAMES: readonly StepFlowEventName[] = /*#__PURE__*/ Object.freeze(
  Object.values(STEP_FLOW_EVENT),
);

const STEP_FLOW_EVENT_NAME_SET: ReadonlySet<string> = new Set<string>(STEP_FLOW_EVENT_NAMES);

/** Runtime type guard checking whether an unknown value is a canonical `StepFlowEventName`. */
export const isStepFlowEventName = (value: unknown): value is StepFlowEventName =>
  typeof value === 'string' && STEP_FLOW_EVENT_NAME_SET.has(value);

/** Canonical closed-world close reasons emitted with `sbc-step-flow-close`. */
export const STEP_FLOW_CLOSE_REASON = /*#__PURE__*/ Object.freeze({
  CLOSE_BUTTON: 'close-button',
  BACKDROP: 'backdrop',
  ESCAPE: 'escape',
  BACK_ROOT: 'back-root',
  COMPLETE: 'complete',
  PROGRAMMATIC: 'programmatic',
} as const);

/** Union of canonical `StepFlowCloseReason` values. */
export type StepFlowCloseReason = (typeof STEP_FLOW_CLOSE_REASON)[keyof typeof STEP_FLOW_CLOSE_REASON];

/** Ordered canonical `<sbc-step-flow-modal>` close reasons for runtime guards and validation. */
export const STEP_FLOW_CLOSE_REASONS: readonly StepFlowCloseReason[] = /*#__PURE__*/ Object.freeze(
  Object.values(STEP_FLOW_CLOSE_REASON),
);

const STEP_FLOW_CLOSE_REASON_SET: ReadonlySet<string> = new Set<string>(STEP_FLOW_CLOSE_REASONS);

/** Runtime type guard checking whether an unknown value is a canonical `StepFlowCloseReason`. */
export const isStepFlowCloseReason = (value: unknown): value is StepFlowCloseReason =>
  typeof value === 'string' && STEP_FLOW_CLOSE_REASON_SET.has(value);
