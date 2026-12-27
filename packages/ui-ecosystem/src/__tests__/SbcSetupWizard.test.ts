import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSetupWizard } from '@openwebclient/ui-ecosystem/SbcSetupWizard';
import { mountComponent } from '#test-harness';

describe('SbcSetupWizard', () => {
  it('advances through all setup steps and emits sbc-wizard-complete with collected values', () => {
    const { root, dispatched } = mountComponent(SbcSetupWizard);
    assert.ok(root.innerHTML.includes('Setup Step 1 / 5'));

    root.querySelector('button[data-dir="next"]')?.click();
    assert.ok(root.innerHTML.includes('Setup Step 2 / 5'));
    root.querySelector('button[data-dir="back"]')?.click();
    assert.ok(root.innerHTML.includes('Setup Step 1 / 5'));

    for (let i = 0; i < 4; i += 1) {
      root.querySelector('button[data-dir="next"]')?.click();
    }
    assert.ok(root.innerHTML.includes('Setup Step 5 / 5'));
    root.querySelector('button[data-dir="finish"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-wizard-complete');
    assert.equal(dispatched[0]?.detail['adminUsername'], 'admin');
  });
});
