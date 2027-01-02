import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KEYBOARD_KEY } from '../device/keyboard.ts';

describe('keyboard', () => {
  it('freezes KEYBOARD_KEY with canonical W3C KeyboardEvent.key values', () => {
    assert.equal(Object.isFrozen(KEYBOARD_KEY), true);
    assert.equal(KEYBOARD_KEY.ESCAPE, 'Escape');
    assert.equal(KEYBOARD_KEY.ENTER, 'Enter');
    assert.equal(KEYBOARD_KEY.SPACE, ' ');
    assert.equal(KEYBOARD_KEY.MEDIA_PLAY_PAUSE, 'MediaPlayPause');
  });
});
