import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcVirtualKeyboard } from '../SbcVirtualKeyboard.ts';
import { mountComponent } from '#test-harness';

describe('SbcVirtualKeyboard', () => {
  it('emits sbc-key-press for characters and control keys', () => {
    const { root, dispatched } = mountComponent(SbcVirtualKeyboard);
    root.querySelector('button[data-key="B"]')?.click();
    root.querySelector('button[data-key="SPACE"]')?.click();
    root.querySelector('button[data-key="BACKSPACE"]')?.click();

    assert.deepEqual(
      dispatched.map((e) => e.detail['key']),
      ['B', 'SPACE', 'BACKSPACE'],
    );
    assert.equal(dispatched[0]?.type, 'sbc-key-press');
  });
});
