import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcProfileSwitcher } from '../SbcProfileSwitcher.ts';
import { mountComponent } from '#test-harness';

describe('SbcProfileSwitcher', () => {
  it('emits sbc-profile-select on click', () => {
    const { root, dispatched } = mountComponent(SbcProfileSwitcher, {
      props: { profiles: [{ id: 'p-1', name: 'Primary' }] },
    });
    root.querySelector('button[data-id="p-1"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-profile-select', detail: { profileId: 'p-1' } });
  });
});
