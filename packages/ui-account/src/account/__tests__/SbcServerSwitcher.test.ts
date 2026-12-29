import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcServerSwitcher } from '@openwebclient/ui-account';
import { mountComponent } from '#test-harness';

describe('SbcServerSwitcher', () => {
  it('renders servers and QuickConnect state and emits server/auth actions', () => {
    const { root, dispatched } = mountComponent(SbcServerSwitcher, {
      props: {
        servers: [{ id: 'srv-1', name: 'Home Jellyfin', url: 'https://jf.local', version: '10.9' }],
        activeServerId: 'srv-1',
        quickConnectState: { code: '123456', secret: 'sec-1' },
      },
    });

    assert.ok(root.innerHTML.includes('Home Jellyfin'));
    assert.ok(root.innerHTML.includes('123456'));

    root.querySelector('button[data-connect="srv-1"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-server-action');
    assert.equal(dispatched[0]?.detail['action'], 'connect');

    root.querySelector('#btn-qc-poll')?.click();
    assert.equal(dispatched[1]?.type, 'sbc-server-auth');
    assert.equal(dispatched[1]?.detail['mode'], 'quick-connect-poll');
    assert.equal(dispatched[1]?.detail['secret'], 'sec-1');

    root.querySelector('#btn-demo-mode')?.click();
    assert.equal(dispatched[2]?.detail['action'], 'demo-mode');
  });
});
