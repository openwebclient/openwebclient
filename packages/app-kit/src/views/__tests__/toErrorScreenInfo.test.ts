import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toUserSafeError } from '@openwebclient/data-types/error';
import { toErrorScreenInfo } from '../sharedServerAdminViews.ts';

describe('app-kit/views/toErrorScreenInfo', () => {
  it('maps UserSafeError into <sbc-error-screen> props and recovery CTAs', () => {
    const safe = toUserSafeError({ code: 'ERR-NET-001', correlationId: 'corr-xyz-1' });
    const info = toErrorScreenInfo(safe, '/player/scifi-007');

    assert.equal(info.code, 'ERR-NET-001');
    assert.equal(info.category, 'network');
    assert.equal(info.correlationId, 'corr-xyz-1');
    assert.equal(info.retryable, true);
    assert.ok(info.actions && info.actions.length >= 2);
    assert.equal(info.actions[0]?.action, 'reconnect');
    assert.equal(info.actions[0]?.label, 'Reconnect Server');
    assert.equal(info.actions[0]?.primary, true);
  });

  it('maps missing error to ERR-ROUTE-404 with Return Home CTA', () => {
    const info = toErrorScreenInfo(null, '/player/missing');
    assert.equal(info.code, 'ERR-ROUTE-404');
    assert.equal(info.severity, 'warn');
    assert.equal(info.actions?.[0]?.action, 'home');
  });
});
