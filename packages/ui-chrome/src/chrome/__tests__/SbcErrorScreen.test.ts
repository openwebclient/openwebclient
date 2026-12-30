import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcErrorScreen } from '../SbcErrorScreen.ts';
import { mountComponent } from '#test-harness';

describe('SbcErrorScreen', () => {
  it('renders error info and emits sbc-error-recovery for auth errors', () => {
    const { root, dispatched } = mountComponent(SbcErrorScreen, {
      props: {
        errorInfo: { code: 'ERR_AUTH', category: 'auth', message: 'Expired', retryable: true },
      },
    });

    assert.match(root.innerHTML, /ERR_AUTH/);
    const btn = root.querySelector('button[data-recovery="reauth"]');
    assert.ok(btn);
    btn.click();
    assert.equal(dispatched[0]?.type, 'sbc-error-recovery');
    assert.equal(dispatched[0]?.detail['action'], 'reauth');
  });

  it('renders correlationId badge, title, and network reconnect/copy-code CTAs', () => {
    const { root, dispatched } = mountComponent(SbcErrorScreen, {
      props: {
        errorInfo: {
          code: 'ERR-NET-001',
          category: 'network',
          title: 'Server Unreachable',
          message: 'Unable to reach media server.',
          correlationId: 'corr-xyz-99',
          retryable: true,
        },
      },
    });

    assert.match(root.innerHTML, /Server Unreachable/);
    assert.match(root.innerHTML, /Ref: corr-xyz-99/);
    assert.ok(root.querySelector('button[data-recovery="reconnect"]'));
    const copyBtn = root.querySelector('button[data-recovery="copy-code"]');
    assert.ok(copyBtn);
    copyBtn.click();
    assert.equal(dispatched[0]?.detail['action'], 'copy-code');
  });

  it('supports custom configurable CTA actions and escapes HTML safely', () => {
    const { root, dispatched } = mountComponent(SbcErrorScreen, {
      props: {
        errorInfo: {
          code: 'ERR-ROUTE-404',
          category: 'deeplink',
          message: '<script>alert(1)</script>',
          actions: [
            { action: 'home', label: 'Go Home', primary: true },
            { action: 'dismiss', label: 'Dismiss' },
          ],
        },
      },
    });

    assert.doesNotMatch(root.innerHTML, /<script>/);
    assert.match(root.innerHTML, /&lt;script&gt;/);
    const dismissBtn = root.querySelector('button[data-recovery="dismiss"]');
    assert.ok(dismissBtn);
    dismissBtn.click();
    assert.equal(dispatched[0]?.detail['action'], 'dismiss');
  });
});
