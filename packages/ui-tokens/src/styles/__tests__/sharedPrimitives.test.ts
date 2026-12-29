import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SBC_SHARED_PRIMITIVE_CSS,
  SBC_SHELL_BASE_CSS,
  SBC_UI_CONSTANTS,
} from '../sharedPrimitives.ts';

describe('ui-tokens/styles sharedPrimitives', () => {
  it('exposes frozen UI timing/token constants and reusable primitive + shell stylesheets', () => {
    assert.equal(SBC_UI_CONSTANTS.BOOT_SHELL_DELAY_MS, 180);
    assert.equal(SBC_UI_CONSTANTS.TOAST_AUTO_DISMISS_MS, 5000);
    assert.equal(SBC_UI_CONSTANTS.MIN_HIT_TARGET_PX, 40);
    assert.equal(SBC_UI_CONSTANTS.STORAGE_KEYS.DISPLAY_THEME, 'openclient-theme');
    assert.equal(SBC_UI_CONSTANTS.STORAGE_KEYS.GUIDED_TOUR_PREFIX, 'openclient.guidedTourDismissed.v1');
    assert.ok(SBC_UI_CONSTANTS.KEYFRAME_LIVE_PULSE.includes('@keyframes livePulse'));
    assert.ok(SBC_SHARED_PRIMITIVE_CSS.includes('.sbc-pill'));
    assert.ok(SBC_SHARED_PRIMITIVE_CSS.includes('.sbc-btn-primary'));
    assert.ok(SBC_SHELL_BASE_CSS.includes(':not(:defined){visibility:hidden}'));
    assert.ok(SBC_SHELL_BASE_CSS.includes('animation:sbcBootReveal 160ms ease 180ms forwards'));
    assert.ok(SBC_SHELL_BASE_CSS.includes('.sbc-panel-header'));
  });
});
