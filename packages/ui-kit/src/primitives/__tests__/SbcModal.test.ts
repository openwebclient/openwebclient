import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcModal } from '../SbcModal.ts';
import { mountComponent } from '#test-harness';

describe('SbcModal', () => {
  it('stays empty until open attribute is set and emits sbc-modal-action', () => {
    const { el, root, dispatched } = mountComponent(SbcModal, {
      attrs: { heading: 'Delete?' },
    });
    assert.equal(root.innerHTML, '');

    el.setAttribute('open', '');
    assert.match(root.innerHTML, /Delete\?/);
    assert.match(root.innerHTML, /backdrop-filter:\s*blur/);
    root.querySelector('button[data-action="confirm"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-modal-action', detail: { action: 'confirm' } });

    const backdrop = root.querySelector('.backdrop');
    backdrop?.dispatchEvent({ type: 'click', target: backdrop });
    assert.deepEqual(dispatched[1], { type: 'sbc-modal-action', detail: { action: 'cancel' } });
  });
});
