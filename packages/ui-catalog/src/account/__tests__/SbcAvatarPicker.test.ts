import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAvatarPicker } from '../SbcAvatarPicker.ts';
import { mountComponent } from '#test-harness';

describe('SbcAvatarPicker', () => {
  it('renders ARIA radio roles and emits sbc-avatar-select on click', () => {
    const avPicker = mountComponent(SbcAvatarPicker);
    assert.match(avPicker.root.innerHTML, /role="radio" aria-checked="true"/);
    avPicker.root.querySelectorAll('button[data-avatar]')[1]?.click();
    assert.equal(avPicker.dispatched[0]?.type, 'sbc-avatar-select');
  });
});
