import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KEYBOARD_KEY, UI_KIT_EVENTS } from '../uiKitConstants.ts';

describe('uiKitConstants', () => {
  it('freezes UI_KIT_EVENTS and KEYBOARD_KEY maps', () => {
    assert.equal(Object.isFrozen(UI_KIT_EVENTS), true);
    assert.equal(Object.isFrozen(KEYBOARD_KEY), true);
    assert.equal(UI_KIT_EVENTS.ACTIVATE, 'sbc-activate');
    assert.equal(UI_KIT_EVENTS.SLIDER_INPUT, 'sbc-slider-input');
    assert.equal(KEYBOARD_KEY.ESCAPE, 'Escape');
    assert.equal(KEYBOARD_KEY.ARROW_LEFT, 'ArrowLeft');
  });
});
