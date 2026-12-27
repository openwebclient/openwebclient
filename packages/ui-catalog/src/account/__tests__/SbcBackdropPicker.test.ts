import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBackdropPicker } from '../SbcBackdropPicker.ts';
import { mountComponent } from '#test-harness';

describe('SbcBackdropPicker', () => {
  it('renders backdrop options and emits sbc-backdrop-select on click', () => {
    const bgPicker = mountComponent(SbcBackdropPicker);
    bgPicker.root.querySelectorAll('button[data-backdrop]')[1]?.click();
    assert.equal(bgPicker.dispatched[0]?.type, 'sbc-backdrop-select');
  });
});
