import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACCOUNT_MENU_ATTR,
  ACCOUNT_MENU_ATTRS,
  ACCOUNT_MENU_CLOSE_REASON,
  ACCOUNT_MENU_EVENT,
  isAccountMenuAttr,
  isAccountMenuCloseReason,
  isAccountMenuEventName,
} from '../accountMenuEvents.ts';

describe('accountMenuEvents', () => {
  it('freezes ACCOUNT_MENU_ATTR and validates members with isAccountMenuAttr', () => {
    assert.equal(Object.isFrozen(ACCOUNT_MENU_ATTR), true);
    assert.equal(Object.isFrozen(ACCOUNT_MENU_ATTRS), true);
    assert.equal(ACCOUNT_MENU_ATTR.OPEN, 'open');
    assert.equal(isAccountMenuAttr('open'), true);
    assert.equal(isAccountMenuAttr('closed'), false);
    assert.equal(isAccountMenuAttr(42), false);
    assert.equal(isAccountMenuEventName(ACCOUNT_MENU_EVENT.CLOSE), true);
    assert.equal(isAccountMenuCloseReason(ACCOUNT_MENU_CLOSE_REASON.ESCAPE), true);
  });
});
