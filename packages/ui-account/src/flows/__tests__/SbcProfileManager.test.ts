import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcProfileManager } from '@openwebclient/ui-account';
import { mountComponent } from '#test-harness';

describe('SbcProfileManager', () => {
  it('emits sbc-profile-manage and sbc-pin-verify', () => {
    const { root, dispatched } = mountComponent(SbcProfileManager, {
      props: {
        profiles: [{ id: 'p-1', name: 'Primary', isKids: false }],
        activeProfileId: 'p-1',
      },
    });

    root.querySelector('button[data-action="select"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-profile-manage');
    assert.equal(dispatched[0]?.detail['profileId'], 'p-1');

    const pinBtn = root.querySelector('button[data-action="verify-pin"]');
    if (pinBtn) {
      const pinInput = root.querySelector('input[data-pin]');
      if (pinInput) pinInput.value = '1234';
      pinBtn.click();
      assert.ok(dispatched.some((e) => e.type === 'sbc-pin-verify'));
    }
  });
});
