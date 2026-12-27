import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcButton } from '../SbcButton.ts';
import { mountComponent } from '#test-harness';

describe('SbcButton', () => {
  it('renders escaped label and emits sbc-activate on click', () => {
    const { root, dispatched } = mountComponent(SbcButton, {
      attrs: { label: 'Play <Now>', variant: 'secondary' },
    });
    assert.match(root.innerHTML, /Play &lt;Now&gt;/);
    root.querySelector('button')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-activate');
    assert.equal(dispatched[0]?.detail['variant'], 'secondary');
  });
});
