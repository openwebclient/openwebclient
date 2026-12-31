import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAuthGate, SbcServerSwitcher } from '@openwebclient/ui-account';
import { createServerSwitcherTemplate } from '../serverSwitcherDom.ts';
import { mountComponent } from '#test-harness';

describe('TV login form D-pad focus navigation (#329)', () => {
  it('omits native required attribute on username and password-auth-form uses novalidate', () => {
    const html = createServerSwitcherTemplate();
    assert.match(html, /<form id="password-auth-form" novalidate>/);
    const usernameInputMatch = html.match(/<input name="username"[^>]*>/);
    assert.ok(usernameInputMatch, 'username input must exist in template');
    assert.equal(/(?<![-\w])required(?![-\w=])/.test(usernameInputMatch[0]), false, 'username input must not set native required');
    assert.match(usernameInputMatch[0], /aria-required="true"/);
  });

  it('allows QuickConnect trigger with blank username and shows non-trapping validation on empty submit', () => {
    const mounted = mountComponent(SbcServerSwitcher);
    mounted.el.servers = [{ id: 'srv-1', name: 'TV Server', url: 'https://jf.local' }];
    mounted.el.activeServerId = 'srv-1';

    const form = mounted.root.querySelector('#password-auth-form');
    const qcBtn = mounted.root.querySelector('#btn-qc-start');
    const statusEl = mounted.root.querySelector('[data-slot="status-message"]');
    const usernameInput = mounted.root.querySelector('input[name="username"]');
    assert.ok(form && qcBtn && statusEl && usernameInput);

    // Submitting with blank username shows inline validation without dispatching auth or trapping focus.
    form.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    assert.equal(mounted.dispatched.length, 0);
    assert.equal(usernameInput.getAttribute('aria-invalid'), 'true');
    assert.equal(statusEl.textContent, 'Username is required to sign in.');
    assert.equal(statusEl.getAttribute('hidden'), null);

    // QuickConnect remains reachable and functional with blank username.
    qcBtn.click();
    assert.equal(mounted.dispatched.length, 1);
    assert.equal(mounted.dispatched[0]?.type, 'sbc-server-auth');
    assert.equal(mounted.dispatched[0]?.detail['mode'], 'quick-connect-start');
  });

  it('uses non-trapping inline validation on SbcAuthGate email mode', () => {
    const mounted = mountComponent(SbcAuthGate, { attrs: { mode: 'email' } });
    assert.equal(/(?<![-\w])required(?![-\w=])/.test(mounted.root.innerHTML), false, 'email login form must not set native required');

    mounted.root.querySelector('form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    assert.equal(mounted.dispatched.length, 0);
    assert.match(mounted.root.innerHTML, /Email is required to sign in\./);
  });
});
