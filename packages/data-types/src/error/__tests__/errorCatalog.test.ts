import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ERROR_REGISTRY, lookupErrorRegistryEntry, toUserSafeError } from '../index.ts';

describe('error taxonomy catalog', () => {
  it('exposes exhaustive ERR-* and BEX-* registry entries', () => {
    assert.ok(Object.keys(ERROR_REGISTRY).length >= 26);
    const net = lookupErrorRegistryEntry('ERR-NET-001');
    assert.equal(net?.domain, 'NET');
    assert.equal(net?.retryable, true);
    assert.ok(net?.defaultActions.includes('reconnect'));

    const bex = lookupErrorRegistryEntry('BEX-STREAM-LIMIT-REACHED');
    assert.equal(bex?.isBusinessRestriction, true);
    assert.equal(bex?.alertOps, false);
    assert.equal(lookupErrorRegistryEntry('NON_EXISTENT'), null);
  });

  it('scrubs internal URLs, tokens, and stack frames in toUserSafeError', () => {
    const safe = toUserSafeError({
      code: 'ERR-AUTH-001',
      correlationId: 'corr-123',
      message: 'Failed calling https://internal.jellyfin.local:8096/Users?token=secret123 at fetchUser (app.ts:42)',
    });

    assert.equal(safe.code, 'ERR-AUTH-001');
    assert.equal(safe.correlationId, 'corr-123');
    assert.doesNotMatch(safe.message, /internal\.jellyfin\.local/);
    assert.doesNotMatch(safe.message, /app\.ts:42/);
    assert.match(safe.message, /\[redacted-url\]/);
  });
});
