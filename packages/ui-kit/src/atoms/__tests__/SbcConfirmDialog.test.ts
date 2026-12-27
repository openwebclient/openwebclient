import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcConfirmDialog } from '../SbcConfirmDialog.ts';
import { mountComponent } from '#test-harness';

describe('SbcConfirmDialog', () => {
  it('renders prompt and emits sbc-confirm and sbc-cancel actions', () => {
    const confirm = mountComponent(SbcConfirmDialog, { attrs: { prompt: 'Delete item?', tone: 'danger' } });
    assert.ok(confirm.root.innerHTML.includes('Delete item?'));
    confirm.root.querySelector('button[data-action="confirm"]')?.click();
    assert.equal(confirm.dispatched[0]?.type, 'sbc-confirm');

    confirm.root.querySelector('button[data-action="cancel"]')?.click();
    assert.equal(confirm.dispatched[1]?.type, 'sbc-cancel');
  });
});
