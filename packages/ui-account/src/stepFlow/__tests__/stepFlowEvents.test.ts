import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  STEP_FLOW_CLOSE_REASON,
  STEP_FLOW_EVENT,
  STEP_FLOW_MODAL_ATTR,
  STEP_FLOW_MODAL_ATTRS,
  isStepFlowCloseReason,
  isStepFlowEventName,
  isStepFlowModalAttr,
} from '../stepFlowEvents.ts';

describe('stepFlowEvents', () => {
  it('freezes STEP_FLOW_MODAL_ATTR and validates members with isStepFlowModalAttr', () => {
    assert.equal(Object.isFrozen(STEP_FLOW_MODAL_ATTR), true);
    assert.equal(Object.isFrozen(STEP_FLOW_MODAL_ATTRS), true);
    assert.equal(STEP_FLOW_MODAL_ATTR.OPEN, 'open');
    assert.equal(isStepFlowModalAttr('open'), true);
    assert.equal(isStepFlowModalAttr('hidden'), false);
    assert.equal(isStepFlowModalAttr(null), false);
    assert.equal(isStepFlowEventName(STEP_FLOW_EVENT.OPEN), true);
    assert.equal(isStepFlowCloseReason(STEP_FLOW_CLOSE_REASON.ESCAPE), true);
  });
});
