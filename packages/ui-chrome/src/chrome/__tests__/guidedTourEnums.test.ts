import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GUIDED_TOUR_DOM_ATTR, isGuidedTourDomAttr } from '../guidedTourEnums.ts';

describe('guidedTourEnums', () => {
  it('freezes GUIDED_TOUR_DOM_ATTR and validates members with isGuidedTourDomAttr', () => {
    assert.equal(Object.isFrozen(GUIDED_TOUR_DOM_ATTR), true);
    assert.equal(GUIDED_TOUR_DOM_ATTR.ARIA_DISABLED, 'aria-disabled');
    assert.equal(GUIDED_TOUR_DOM_ATTR.DISABLED, 'disabled');
    assert.equal(GUIDED_TOUR_DOM_ATTR.DATA_STEP_DONE, 'data-step-done');
    assert.equal(isGuidedTourDomAttr('aria-disabled'), true);
    assert.equal(isGuidedTourDomAttr('disabled'), true);
    assert.equal(isGuidedTourDomAttr('data-step-done'), true);
    assert.equal(isGuidedTourDomAttr('aria-hidden'), false);
    assert.equal(isGuidedTourDomAttr(undefined), false);
  });
});
