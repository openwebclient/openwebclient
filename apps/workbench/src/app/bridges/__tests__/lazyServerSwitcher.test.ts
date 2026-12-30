import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createReactiveStore } from '@openwebclient/core/store/index';
import { SbcServerSwitcher } from '@openwebclient/ui-account';
import { asDomDouble, MockElement, mountComponent } from '#test-harness';
import { createLazyServerSwitcher } from '../lazyServerSwitcher.ts';

describe('lazyServerSwitcher', () => {
  it('reuses controller per host, passes clean targetUrl, and handles sbc-server-auth with feedback', async () => {
    const store = createReactiveStore({ eventBus: createEventBus() });
    let controllerCreations = 0;
    const authCalls: Array<{ username: string; serverUrl?: string }> = [];
    const { el: switcherEl, root } = mountComponent(SbcServerSwitcher);

    const host = new MockElement('div');
    host.querySelector = () => asDomDouble(switcherEl);
    const hostEl = asDomDouble<HTMLElement>(host);

    const renderSwitcher = createLazyServerSwitcher({
      store,
      applyBackendFlavor: async () => {},
      onSummaryChange: () => {},
      renderState: () => {},
      loadControllerModule: async () => ({
        createServerSwitchController: () => {
          controllerCreations += 1;
          return {
            store: asDomDouble({}),
            getSummary: () => 'Home (gateway)',
            getProbeStatus: () => '',
            getAuthState: () => ({ authenticated: false, serverUrl: null, user: null, quickConnect: null }),
            listProfiles: () => [{
              id: 'gw-1',
              name: 'Home',
              targetUrl: 'https://jf.local:8096',
              gatewayUrl: 'https://gw.example.com',
              mode: 'gateway',
              flavor: 'jellyfin',
            }],
            getActiveProfile: () => ({
              id: 'gw-1',
              name: 'Home',
              targetUrl: 'https://jf.local:8096',
              gatewayUrl: 'https://gw.example.com',
              mode: 'gateway',
              flavor: 'jellyfin',
            }),
            getNegotiation: () => ({
              mode: 'gateway',
              reason: 'Gateway active',
              targetOrigin: 'https://jf.local:8096',
              gatewayOrigin: 'https://gw.example.com',
              requiresPrivateNetworkAccess: false,
              mixedContentBlocked: false,
            }),
            selectServer: async () => true,
            saveCustomServer: async () => ({ ok: false, error: 'Enter a valid http:// or https:// server URL.' }),
            removeServer: () => true,
            probeActiveGateway: async () => ({ ok: true, message: 'ok' }),
            signInWithPassword: async (input) => {
              authCalls.push({ username: input.username, ...(input.serverUrl ? { serverUrl: input.serverUrl } : {}) });
              return { ok: true, user: { id: 'u-1', name: input.username } };
            },
            startQuickConnect: async () => ({ ok: true, code: '112233', secret: 's-1' }),
            pollQuickConnect: async () => ({ ok: true, authenticated: true, user: { id: 'u-1', name: 'QC' } }),
          };
        },
      }),
    });

    renderSwitcher(hostEl);
    await new Promise((r) => setTimeout(r, 10));
    renderSwitcher(hostEl);
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(controllerCreations, 1);

    const usernameInput = root.querySelector('input[name="username"]');
    const passwordInput = root.querySelector('input[name="password"]');
    assert.ok(usernameInput && passwordInput);
    usernameInput.value = 'alice';
    passwordInput.value = 'secret';

    root.querySelector('#password-auth-form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(authCalls.length, 1);
    assert.equal(authCalls[0]?.username, 'alice');
    assert.equal(authCalls[0]?.serverUrl, 'https://jf.local:8096');
    assert.ok(root.innerHTML.includes('Signed in as alice.'));
  });
});
