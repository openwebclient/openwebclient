import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAuthGate } from '@openwebclient/ui-account';
import { mountComponent } from '#test-harness';

describe('SbcAuthGate', () => {
  it('supports email form submit, quick-connect pairing, and status message', () => {
    const emailMount = mountComponent(SbcAuthGate, { attrs: { mode: 'email' } });
    emailMount.el.statusMessage = 'Ready to sign in';
    assert.match(emailMount.root.innerHTML, /Ready to sign in/);
    const emailInput = emailMount.root.querySelector('input[name="email"]');
    assert.ok(emailInput);
    emailInput.value = 'dev@example.com';
    emailMount.root.querySelector('form')?.dispatchEvent({ type: 'submit' });
    assert.equal(emailMount.dispatched[0]?.type, 'sbc-auth-submit');
    assert.equal(emailMount.dispatched[0]?.detail['email'], 'dev@example.com');

    const qcMount = mountComponent(SbcAuthGate, {
      attrs: { mode: 'quick-connect', 'device-code': 'QC-9999' },
    });
    assert.match(qcMount.root.innerHTML, /QC-9999/);
    qcMount.root.querySelector('button[data-action="pair"]')?.click();
    assert.equal(qcMount.dispatched[0]?.detail['mode'], 'quick-connect');
  });
});
