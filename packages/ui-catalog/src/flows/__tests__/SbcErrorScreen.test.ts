import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcErrorScreen } from '../SbcErrorScreen.ts';
import { mountComponent } from '#test-harness';

describe('SbcErrorScreen', () => {
  it('renders error info and emits sbc-error-recovery', () => {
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
});
