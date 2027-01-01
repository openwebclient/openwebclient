import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ARIA_STATE_ATTR,
  KEYBOARD_KEY,
  UI_KIT_EVENTS,
  isAriaStateAttr,
} from '../uiKitConstants.ts';

describe('uiKitConstants', () => {
  it('freezes ARIA_STATE_ATTR and validates isAriaStateAttr runtime guard', () => {
    assert.equal(Object.isFrozen(ARIA_STATE_ATTR), true);
    assert.equal(ARIA_STATE_ATTR.DISABLED, 'aria-disabled');
    assert.equal(ARIA_STATE_ATTR.BUSY, 'aria-busy');
    assert.equal(ARIA_STATE_ATTR.PRESSED, 'aria-pressed');

    assert.equal(isAriaStateAttr('aria-disabled'), true);
    assert.equal(isAriaStateAttr('aria-busy'), true);
    assert.equal(isAriaStateAttr('aria-pressed'), true);
    assert.equal(isAriaStateAttr('aria-hidden'), false);
    assert.equal(isAriaStateAttr(null), false);
    assert.equal(isAriaStateAttr(123), false);
  });

  it('freezes UI_KIT_EVENTS and KEYBOARD_KEY registries', () => {
    assert.equal(Object.isFrozen(UI_KIT_EVENTS), true);
    assert.equal(Object.isFrozen(KEYBOARD_KEY), true);
    assert.equal(UI_KIT_EVENTS.ACTIVATE, 'sbc-activate');
    assert.equal(KEYBOARD_KEY.ENTER, 'Enter');
  });
});
