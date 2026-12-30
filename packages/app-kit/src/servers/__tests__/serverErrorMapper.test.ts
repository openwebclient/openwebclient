import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapAuthErrorToUserSafe, mapProbeErrorToUserSafe } from '../serverErrorMapper.ts';

describe('app-kit/servers/serverErrorMapper', () => {
  it('maps probe errors to ERR-NET-* with LAN Bridge hints for mixed-content and CORS/PNA', () => {
    const cors = mapProbeErrorToUserSafe('CORS_OR_PNA_BLOCKED', 'Blocked by CORS.');
    assert.equal(cors.code, 'ERR-NET-003');
    assert.equal(cors.userSafeError.code, 'ERR-NET-003');
    assert.equal(cors.showLanBridgeHint, true);
    assert.ok(cors.recoveryHint?.includes('LAN Bridge'));

    const timeout = mapProbeErrorToUserSafe('TIMEOUT', 'Timed out.');
    assert.equal(timeout.code, 'ERR-NET-001');
    assert.equal(timeout.showLanBridgeHint, true);
  });

  it('maps auth failures to ERR-AUTH-* and network failures to ERR-NET-*', () => {
    const invalid = mapAuthErrorToUserSafe(new Error('401 Unauthorized: invalid credentials'), 'Sign-in failed');
    assert.equal(invalid.code, 'ERR-AUTH-003');
    assert.equal(invalid.showLanBridgeHint, false);

    const expired = mapAuthErrorToUserSafe(new Error('Access token expired'), 'Sign-in failed');
    assert.equal(expired.code, 'ERR-AUTH-001');

    const forbidden = mapAuthErrorToUserSafe(new Error('403 Forbidden'), 'Sign-in failed');
    assert.equal(forbidden.code, 'ERR-AUTH-002');

    const net = mapAuthErrorToUserSafe(new Error('Failed to fetch'), 'Sign-in failed');
    assert.equal(net.code, 'ERR-NET-001');
    assert.equal(net.showLanBridgeHint, true);
  });
});
