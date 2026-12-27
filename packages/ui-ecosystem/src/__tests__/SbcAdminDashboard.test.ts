import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAdminDashboard } from '@openwebclient/ui-ecosystem/SbcAdminDashboard';
import { mountComponent } from '#test-harness';

describe('SbcAdminDashboard', () => {
  it('emits refresh-library action when refresh button is clicked', () => {
    const admin = mountComponent(SbcAdminDashboard, {
      props: { serverInfo: { version: '10.9.0' } },
    });
    assert.ok(admin.root.innerHTML.includes('10.9.0'));
    admin.root.querySelector('button[data-action="refresh-library"]')?.click();
    assert.deepEqual(admin.dispatched[0], {
      type: 'sbc-admin-action',
      detail: { action: 'refresh-library' },
    });
  });
});
