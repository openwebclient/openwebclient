import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCustomLists } from '@openwebclient/ui-catalog';
import { mountComponent } from '#test-harness';

describe('SbcCustomLists', () => {
  it('creates, opens, and deletes custom media lists', () => {
    const { root, dispatched } = mountComponent(SbcCustomLists, {
      props: { lists: [{ id: 'l-1', name: 'Sci-Fi Picks', itemIds: ['m-1', 'm-2'] }] },
    });

    assert.ok(root.innerHTML.includes('Sci-Fi Picks'));
    const input = root.querySelector('#new-list-name');
    if (input) input.value = 'Weekend Queue';
    root.querySelector('#btn-create')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-custom-list-action', detail: { action: 'create', name: 'Weekend Queue' } });

    root.querySelector('button[data-open="l-1"]')?.click();
    assert.deepEqual(dispatched[1], { type: 'sbc-custom-list-action', detail: { action: 'open', listId: 'l-1' } });

    root.querySelector('button[data-delete="l-1"]')?.click();
    assert.deepEqual(dispatched[2], { type: 'sbc-custom-list-action', detail: { action: 'delete', listId: 'l-1' } });
  });
});
