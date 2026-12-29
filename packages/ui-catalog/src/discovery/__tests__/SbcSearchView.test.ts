import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSearchView } from '@openwebclient/ui-catalog';
import { mountComponent } from '#test-harness';

describe('SbcSearchView', () => {
  it('emits sbc-search on clear and renders results count and virtual keyboard hint', () => {
    const { root, dispatched } = mountComponent(SbcSearchView, {
      props: {
        query: 'orbit',
        results: [{ id: 'show-1', title: 'Orbital Dynamics', rating: 'PG', year: 2026 }],
        showVirtualKeyboard: true,
      },
    });

    assert.match(root.innerHTML, /Orbital Dynamics/);
    assert.match(root.innerHTML, /1 result/);
    assert.match(root.innerHTML, /data-clear="true"/);

    root.querySelector('button[data-clear]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-search', detail: { query: '' } });
    assert.match(root.innerHTML, /<kbd class="kbd-hint"/);
  });
});
