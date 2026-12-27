import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcNotificationCenter } from '../SbcNotificationCenter.ts';
import { mountComponent } from '#test-harness';

describe('SbcNotificationCenter', () => {
  it('displays alerts and emits sbc-dismiss-notification', () => {
    const { root, dispatched } = mountComponent(SbcNotificationCenter, {
      props: { notifications: [{ id: 'n-1', message: 'Saved offline' }] },
    });
    assert.match(root.innerHTML, /Saved offline/);
    root.querySelector('button[data-id="n-1"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-dismiss-notification', detail: { id: 'n-1' } });
  });
});
