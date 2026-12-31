import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_GAMEPAD_DEADZONE,
  DEFAULT_GAMEPAD_REPEAT_DELAY_MS,
  DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS,
  GAMEPAD_BUTTON_TO_ACTION,
  INPUT_ACTIONS,
  KEYCODE_TO_ACTION,
  KEY_TO_ACTION,
} from '@openwebclient/spatial-nav/input';

describe('input/constants', () => {
  it('defines frozen key, keyCode, and gamepad action lookup tables', () => {
    assert.equal(KEY_TO_ACTION['ArrowRight'], INPUT_ACTIONS.RIGHT);
    assert.equal(KEYCODE_TO_ACTION[10009], INPUT_ACTIONS.BACK);
    assert.equal(KEYCODE_TO_ACTION[461], INPUT_ACTIONS.BACK);
    assert.equal(GAMEPAD_BUTTON_TO_ACTION[0], INPUT_ACTIONS.SELECT);
    assert.equal(DEFAULT_GAMEPAD_DEADZONE, 0.65);
    assert.equal(DEFAULT_GAMEPAD_REPEAT_DELAY_MS, 350);
    assert.equal(DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS, 150);
  });
});
