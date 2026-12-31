import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createReactiveStore } from '@openwebclient/core/store/index';
import { SbcServerSwitcher } from '@openwebclient/ui-account';
import { asDomDouble, MockElement, mountComponent } from '#test-harness';
import { createLazyServerSwitcher } from '../lazyServerSwitcher.ts';

describe('lazyServerSwitcher', () => {
  it('reuses controller per host, drives stepped auth state, and surfaces ERR-AUTH-* banners', async () => {
    const store = createReactiveStore({ eventBus: createEventBus() });
    let controllerCreations = 0;
    let shouldFailAuth = false;
    const authCalls: Array<{ username: string; serverUrl?: string }> = [];
    const authedPayloads: Array<{ serverUrl: string; serverName: string; accessToken: string | null }> = [];
    const { el: switcherEl, root } = mountComponent(SbcServerSwitcher);

    const host = new MockElement('div');
    host.querySelector = () => asDomDouble(switcherEl);
    const hostEl = asDomDouble<HTMLElement>(host);

    const renderSwitcher = createLazyServerSwitcher({
      store,
      applyBackendFlavor: async () => {},
      onSummaryChange: () => {},
      onAuthenticated: (payload) => {
        authedPayloads.push({ serverUrl: payload.serverUrl, serverName: payload.serverName, accessToken: payload.accessToken });
      },
      renderState: () => {},
      loadControllerModule: async () => ({
        createServerSwitchController: () => {
          controllerCreations += 1;
          let authenticated = false;
          let userName: string | null = null;
          return {
            store: asDomDouble({}),
            getSummary: () => 'Home (gateway)',
            getProbeStatus: () => '',
            getAuthState: () => ({
              authenticated,
              serverUrl: authenticated ? 'https://jf.local:8096' : null,
              user: userName ? { id: 'u-1', name: userName } : null,
              quickConnect: null,
            }),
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
              if (shouldFailAuth) {
                return { ok: false, error: '401 Unauthorized: invalid credentials' };
              }
              authenticated = true;
              userName = input.username;
              return { ok: true, user: { id: 'u-1', name: input.username }, accessToken: 'tok-123' };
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
    assert.equal(root.querySelector('[data-bind="server-reachability"]')?.textContent, 'Server: Disconnected');
    assert.equal(root.querySelector('[data-bind="user-session"]')?.textContent, 'Session: Signed Out');
    assert.equal(root.querySelector('[data-slot="auth-section"]')?.hasAttribute('hidden'), true);

    root.querySelector('#btn-err-retry')?.dispatchEvent({ type: 'click' });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(root.querySelector('[data-bind="server-reachability"]')?.textContent, 'Server: Connected (Home)');
    assert.equal(root.querySelector('[data-slot="auth-section"]')?.hasAttribute('hidden'), false);

    const usernameInput = root.querySelector('input[name="username"]');
    const passwordInput = root.querySelector('input[name="password"]');
    assert.ok(usernameInput && passwordInput);
    usernameInput.value = 'alice';
    passwordInput.value = 'wrong';
    shouldFailAuth = true;

    root.querySelector('#password-auth-form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(root.querySelector('[data-bind="error-code"]')?.textContent, 'ERR-AUTH-003');
    assert.equal(root.querySelector('[data-slot="error-banner"]')?.hasAttribute('hidden'), false);

    shouldFailAuth = false;
    passwordInput.value = 'secret';
    root.querySelector('#password-auth-form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(authCalls.length, 2);
    assert.equal(authCalls[1]?.username, 'alice');
    assert.equal(authCalls[1]?.serverUrl, 'https://jf.local:8096');
    assert.equal(root.querySelector('[data-bind="user-session"]')?.textContent, 'Signed In as alice');
    assert.equal(root.querySelector('[data-slot="error-banner"]')?.hasAttribute('hidden'), true);
    assert.ok(root.querySelector('[data-slot="status-message"]')?.textContent.includes('Signed in as alice.'));
    assert.equal(authedPayloads.length, 1);
    assert.equal(authedPayloads[0]?.accessToken, 'tok-123');
    assert.equal(authedPayloads[0]?.serverUrl, 'https://jf.local:8096');
  });
});
