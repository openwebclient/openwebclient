import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Canonical frozen event names emitted by `<sbc-step-flow-modal>`. */
export const STEP_FLOW_EVENT = /*#__PURE__*/ Object.freeze({
  OPEN: 'sbc-step-flow-open',
  CLOSE: 'sbc-step-flow-close',
  COMPLETE: 'sbc-step-flow-complete',
} as const);

/** Union of canonical `<sbc-step-flow-modal>` event names. */
export type StepFlowEventName = (typeof STEP_FLOW_EVENT)[keyof typeof STEP_FLOW_EVENT];

/** Ordered canonical `<sbc-step-flow-modal>` event names for runtime guards and validation. */
export const STEP_FLOW_EVENT_NAMES: readonly StepFlowEventName[] = freezeEnumValues(STEP_FLOW_EVENT);

/** Runtime type guard checking whether an unknown value is a canonical `StepFlowEventName`. */
export const isStepFlowEventName = createEnumGuard(STEP_FLOW_EVENT_NAMES);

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
export const STEP_FLOW_CLOSE_REASONS: readonly StepFlowCloseReason[] = freezeEnumValues(STEP_FLOW_CLOSE_REASON);

/** Runtime type guard checking whether an unknown value is a canonical `StepFlowCloseReason`. */
export const isStepFlowCloseReason = createEnumGuard(STEP_FLOW_CLOSE_REASONS);

/** Canonical host attributes observed by `<sbc-step-flow-modal>`. */
export const STEP_FLOW_MODAL_ATTR = /*#__PURE__*/ Object.freeze({
  OPEN: 'open',
} as const);

/** Union of canonical `<sbc-step-flow-modal>` host attribute names. */
export type StepFlowModalAttr = (typeof STEP_FLOW_MODAL_ATTR)[keyof typeof STEP_FLOW_MODAL_ATTR];

/** Ordered canonical `<sbc-step-flow-modal>` host attribute names for runtime guards and validation. */
export const STEP_FLOW_MODAL_ATTRS: readonly StepFlowModalAttr[] = freezeEnumValues(STEP_FLOW_MODAL_ATTR);

/** Runtime type guard checking whether an unknown value is a canonical `StepFlowModalAttr`. */
export const isStepFlowModalAttr = createEnumGuard(STEP_FLOW_MODAL_ATTRS);
