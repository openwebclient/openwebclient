import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toUserSafeError } from '@openwebclient/data-types/error';
import { SbcServerSwitcher } from '@openwebclient/ui-account';
import { mountComponent } from '#test-harness';

interface PatchMockNode {
  textContent: string;
  value: string;
  innerHTML: string;
  attrs: Map<string, string>;
  listeners: Map<string, Array<(e?: unknown) => void>>;
  focused: boolean;
  getAttribute(k: string): string | null;
  setAttribute(k: string, v: string): void;
  removeAttribute(k: string): void;
  addEventListener(type: string, fn: (e?: unknown) => void): void;
  dispatch(type: string, extra?: Record<string, unknown>): void;
  focus(): void;
}

const createPatchMockNode = (): PatchMockNode => {
  const attrs = new Map<string, string>();
  const listeners = new Map<string, Array<(e?: unknown) => void>>();
  const node: PatchMockNode = {
    textContent: '',
    value: '',
    innerHTML: '',
    attrs,
    listeners,
    focused: false,
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => { attrs.set(k, v); },
    removeAttribute: (k) => { attrs.delete(k); },
    addEventListener: (type, fn) => {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    dispatch: (type, extra = {}) => {
      for (const fn of listeners.get(type) ?? []) {
        fn({ type, preventDefault: () => {}, ...extra });
      }
    },
    focus: () => { node.focused = true; },
  };
  return node;
};

const createPatchShadowHarness = () => {
  const selectors = [
    '[data-step-pill="disconnected"]',
    '[data-step-pill="probing"]',
    '[data-step-pill="connected"]',
    '[data-step-pill="authenticating"]',
    '[data-step-pill="authenticated"]',
    '[data-bind="server-reachability"]',
    '[data-bind="user-session"]',
    '[data-slot="error-banner"]',
    '[data-bind="error-code"]',
    '[data-bind="error-title"]',
    '[data-bind="error-message"]',
    '[data-bind="error-hint"]',
    '[data-bind="servers-heading"]',
    '[data-slot="server-list"]',
    'input[name="serverUrl"]',
    '#add-server-form',
    '#btn-add-server',
    '[data-bind="auth-heading"]',
    '[data-slot="auth-section"]',
    '[data-slot="auth-gate-hint"]',
    '#password-auth-form',
    'input[name="username"]',
    'input[name="password"]',
    '#btn-password-submit',
    '#btn-qc-start',
    '#btn-qc-poll',
    '#btn-demo-mode',
    '[data-slot="qc-panel"]',
    '[data-bind="qc-code"]',
    '[data-slot="status-message"]',
    '#btn-err-retry',
    '#btn-err-dismiss',
  ];

  const nodes = new Map<string, PatchMockNode>();
  for (const sel of selectors) nodes.set(sel, createPatchMockNode());

  let htmlWrites = 0;
  let html = '';
  const el = new SbcServerSwitcher();
  const emitted: Array<{ type: string; detail: Record<string, unknown> }> = [];
  const shadow: Record<string, unknown> = {
    childNodes: [] as unknown[],
    activeElement: null as unknown,
    adoptedStyleSheets: [] as unknown[],
    get innerHTML() { return html; },
    set innerHTML(v: string) { html = v; htmlWrites += 1; shadow['childNodes'] = v ? [{}] : []; },
    querySelector: (sel: string) => nodes.get(sel) ?? null,
    querySelectorAll: () => [],
    prepend: () => {},
  };

  Object.assign(el, {
    shadowRoot: shadow,
    attachShadow: () => shadow,
    dispatchEvent: (ev: { type: string; detail?: Record<string, unknown> }) => {
      emitted.push({ type: ev.type, detail: ev.detail ?? {} });
      return true;
    },
  });

  return { el, shadow, nodes, emitted, getHtmlWrites: () => htmlWrites };
};

describe('SbcServerSwitcher', () => {
  it('mounts strictly once and preserves live inputs & active focus across state updates', () => {
    const { el, shadow, nodes, getHtmlWrites } = createPatchShadowHarness();

    el.servers = [{ id: 'srv-1', name: 'Home Jellyfin', url: 'https://jf.local', version: '10.9' }];
    el.activeServerId = 'srv-1';
    assert.equal(getHtmlWrites(), 1);

    const serverUrlInput = nodes.get('input[name="serverUrl"]')!;
    const usernameInput = nodes.get('input[name="username"]')!;
    const passwordInput = nodes.get('input[name="password"]')!;

    serverUrlInput.value = 'https://custom.local:8096';
    usernameInput.value = 'alice';
    passwordInput.value = 's3cr3t';
    shadow['activeElement'] = usernameInput;

    el.probeBusy = true;
    el.statusMessage = 'Probing…';
    el.quickConnectState = { code: '654321', secret: 'sec-2' };
    el.authBusy = true;

    assert.equal(getHtmlWrites(), 1, 'root.innerHTML must never be rewritten after initial mount');
    assert.equal(shadow['activeElement'], usernameInput, 'Focused input identity must survive re-renders');
    assert.equal(nodes.get('input[name="serverUrl"]')?.value, 'https://custom.local:8096');
    assert.equal(nodes.get('input[name="username"]')?.value, 'alice');
    assert.equal(nodes.get('input[name="password"]')?.value, 's3cr3t');
    assert.equal(nodes.get('#btn-password-submit')?.textContent, 'Signing In…');
    assert.equal(nodes.get('#btn-password-submit')?.getAttribute('disabled'), '');
    assert.equal(nodes.get('#btn-add-server')?.textContent, 'Probing…');
    assert.equal(nodes.get('[data-bind="qc-code"]')?.textContent, '654321');
  });

  it('renders stepped connection/auth phases and separates server reachability from user session', () => {
    const { el, nodes } = createPatchShadowHarness();

    el.connectionState = { phase: 'disconnected' };
    assert.equal(nodes.get('[data-bind="server-reachability"]')?.textContent, 'Server: Disconnected');
    assert.equal(nodes.get('[data-bind="user-session"]')?.textContent, 'Session: Signed Out');
    assert.equal(nodes.get('[data-step-pill="disconnected"]')?.getAttribute('data-step-state'), 'active');

    el.connectionState = { phase: 'probing', serverName: 'Home Jellyfin' };
    assert.equal(nodes.get('[data-bind="server-reachability"]')?.textContent, 'Server: Probing Home Jellyfin…');
    assert.equal(nodes.get('[data-step-pill="probing"]')?.getAttribute('data-step-state'), 'active');

    el.connectionState = { phase: 'connected', serverName: 'Home Jellyfin', latencyMs: 14 };
    assert.equal(nodes.get('[data-bind="server-reachability"]')?.textContent, 'Server: Connected (Home Jellyfin) (14ms)');
    assert.equal(nodes.get('[data-bind="user-session"]')?.textContent, 'Session: Signed Out');
    assert.equal(nodes.get('[data-step-pill="connected"]')?.getAttribute('data-step-state'), 'active');

    el.connectionState = { phase: 'authenticating', serverName: 'Home Jellyfin' };
    assert.equal(nodes.get('[data-bind="user-session"]')?.textContent, 'Session: Authenticating…');
    assert.equal(nodes.get('[data-step-pill="authenticating"]')?.getAttribute('data-step-state'), 'active');

    el.connectionState = { phase: 'authenticated', serverName: 'Home Jellyfin', username: 'alice' };
    assert.equal(nodes.get('[data-bind="user-session"]')?.textContent, 'Signed In as alice');
    assert.equal(nodes.get('[data-step-pill="authenticated"]')?.getAttribute('data-step-state'), 'active');
    assert.equal(nodes.get('[data-step-pill="connected"]')?.getAttribute('data-step-state'), 'done');
  });

  it('renders inline ERR-AUTH-* and ERR-NET-* error banners with LAN Bridge hint and dismiss/retry actions', () => {
    const { el, nodes, emitted } = createPatchShadowHarness();

    el.errorBanner = {
      error: toUserSafeError({ code: 'ERR-NET-003', message: 'Blocked by CORS or Mixed Content.' }),
      showLanBridgeHint: true,
    };

    const bannerEl = nodes.get('[data-slot="error-banner"]')!;
    assert.equal(bannerEl.getAttribute('hidden'), null);
    assert.equal(nodes.get('[data-bind="error-code"]')?.textContent, 'ERR-NET-003');
    assert.equal(nodes.get('[data-bind="error-title"]')?.textContent, 'Secure Connection Failed');
    assert.ok(nodes.get('[data-bind="error-hint"]')?.textContent.includes('LAN Bridge'));

    nodes.get('#btn-err-retry')?.dispatch('click');
    assert.equal(emitted.some((e) => e.type === 'sbc-server-error-retry'), true);

    nodes.get('#btn-err-dismiss')?.dispatch('click');
    assert.equal(bannerEl.getAttribute('hidden'), '');
    assert.equal(emitted.some((e) => e.type === 'sbc-server-error-dismiss'), true);

    el.errorBanner = toUserSafeError({ code: 'ERR-AUTH-003', message: 'Invalid username or password.' });
    assert.equal(nodes.get('[data-bind="error-code"]')?.textContent, 'ERR-AUTH-003');
    assert.equal(nodes.get('[data-bind="error-hint"]')?.getAttribute('hidden'), '');
  });

  it('emits clean origin serverUrl on password submit even when gateway display url contains " via "', () => {
    const { root, dispatched } = mountComponent(SbcServerSwitcher, {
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
  });

  it('hides [data-slot="auth-section"] and shows [data-slot="auth-gate-hint"] when disconnected or probing', () => {
    const { el, nodes } = createPatchShadowHarness();

    el.connectionState = { phase: 'disconnected' };
    assert.equal(nodes.get('[data-slot="auth-section"]')?.getAttribute('hidden'), '');
    assert.equal(nodes.get('[data-slot="auth-gate-hint"]')?.getAttribute('hidden'), null);

    el.connectionState = { phase: 'probing', serverName: 'Home Jellyfin' };
    assert.equal(nodes.get('[data-slot="auth-section"]')?.getAttribute('hidden'), '');
    assert.equal(nodes.get('[data-slot="auth-gate-hint"]')?.getAttribute('hidden'), null);

    for (const phase of ['connected', 'authenticating', 'authenticated'] as const) {
      el.connectionState = { phase, serverName: 'Home Jellyfin', username: 'alice' };
      assert.equal(nodes.get('[data-slot="auth-section"]')?.getAttribute('hidden'), null);
      assert.equal(nodes.get('[data-slot="auth-gate-hint"]')?.getAttribute('hidden'), '');
    }
  });
});
