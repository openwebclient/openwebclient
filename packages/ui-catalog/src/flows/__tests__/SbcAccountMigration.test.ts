import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAccountMigration } from '../SbcAccountMigration.ts';
import { mountComponent } from '#test-harness';

describe('SbcAccountMigration', () => {
  it('supports migrate, soft-register, and federated SSO actions', () => {
    const { el, root, dispatched } = mountComponent(SbcAccountMigration);

    const email = root.querySelector('#mig-email');
    if (email) email.value = 'user@example.com';
    root.querySelector('#btn-migrate')?.click();
    assert.deepEqual(dispatched[0], {
      type: 'sbc-account-migration',
      detail: { action: 'migrate', email: 'user@example.com', hasPassword: false },
    });

    el.mode = 'soft-register';
    root.querySelector('#btn-skip-soft')?.click();
    assert.deepEqual(dispatched[1], { type: 'sbc-account-migration', detail: { action: 'skip-guest' } });

    el.mode = 'sso';
    root.querySelector('button[data-sso="apple"]')?.click();
    assert.deepEqual(dispatched[2], { type: 'sbc-account-migration', detail: { action: 'sso', provider: 'apple' } });
  });
});
