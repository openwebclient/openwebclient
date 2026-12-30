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

  it('preserves live serverUrl, username, and password inputs across setter re-renders', () => {
    const { el, root } = mountComponent(SbcServerSwitcher, {
      props: {
        servers: [{ id: 'srv-1', name: 'Home Jellyfin', url: 'https://jf.local' }],
        activeServerId: 'srv-1',
      },
    });

    const serverUrlInput = root.querySelector('input[name="serverUrl"]');
    const usernameInput = root.querySelector('input[name="username"]');
    const passwordInput = root.querySelector('input[name="password"]');
    assert.ok(serverUrlInput && usernameInput && passwordInput);

    serverUrlInput.value = 'https://custom.local:8096';
    usernameInput.value = 'alice';
    passwordInput.value = 's3cr3t';

    el.statusMessage = 'Connecting…';
    el.quickConnectState = { code: '654321', secret: 'sec-2' };
    el.activeServerId = 'srv-1';

    assert.equal(root.querySelector('input[name="serverUrl"]')?.value, 'https://custom.local:8096');
    assert.equal(root.querySelector('input[name="username"]')?.value, 'alice');
    assert.equal(root.querySelector('input[name="password"]')?.value, 's3cr3t');
  });

  it('emits clean origin serverUrl on password submit even when gateway display url contains " via "', () => {
    const { el, root, dispatched } = mountComponent(SbcServerSwitcher, {
      props: {
        servers: [{
          id: 'gw-1',
          name: 'Gateway Jellyfin',
          url: 'https://jf.local:8096 via https://gw.example.com',
          targetUrl: 'https://jf.local:8096',
        }],
        activeServerId: 'gw-1',
      },
    });

    const usernameInput = root.querySelector('input[name="username"]');
    const passwordInput = root.querySelector('input[name="password"]');
    assert.ok(usernameInput && passwordInput);
    usernameInput.value = 'bob';
    passwordInput.value = 'hunter2';

    root.querySelector('#password-auth-form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0]?.type, 'sbc-server-auth');
    assert.equal(dispatched[0]?.detail['mode'], 'password');
    assert.equal(dispatched[0]?.detail['serverUrl'], 'https://jf.local:8096');
    assert.equal(dispatched[0]?.detail['username'], 'bob');
    assert.equal(dispatched[0]?.detail['password'], 'hunter2');

    el.authBusy = true;
    assert.ok(root.innerHTML.includes('Signing In…'));
  });
});
