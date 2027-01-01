import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BRIDGE_SERVICE_NAME,
  CIRCUIT_STATE,
  DEFAULT_BRIDGE_PORT,
  DEFAULT_CIRCUIT_POLICY,
  GATEWAY_FORWARDED_AUTH_HEADERS,
  GATEWAY_HEADER_PNA_ALLOW,
  GATEWAY_HEADER_PNA_REQ,
  GATEWAY_HEADER_TARGET,
  GATEWAY_HEALTH_PATH,
  GATEWAY_PASSTHROUGH_RESPONSE_HEADERS,
  GATEWAY_PROXY_TARGET_PREFIX,
  isCircuitState,
} from '../constants.ts';

describe('middleware/protocol/constants', () => {
  it('defines canonical bridge defaults, auth headers, and PNA headers', () => {
    assert.equal(BRIDGE_SERVICE_NAME, 'openclient-bridge');
    assert.equal(DEFAULT_BRIDGE_PORT, 8787);
    assert.equal(GATEWAY_HEALTH_PATH, '/health');
    assert.equal(GATEWAY_PROXY_TARGET_PREFIX, '/proxy/t/');
    assert.equal(GATEWAY_HEADER_TARGET, 'x-openclient-target');
    assert.equal(GATEWAY_HEADER_PNA_REQ, 'access-control-request-private-network');
    assert.equal(GATEWAY_HEADER_PNA_ALLOW, 'access-control-allow-private-network');
    assert.ok(GATEWAY_FORWARDED_AUTH_HEADERS.includes('authorization'));
    assert.ok(GATEWAY_FORWARDED_AUTH_HEADERS.includes('x-emby-authorization'));
    assert.ok(GATEWAY_FORWARDED_AUTH_HEADERS.includes('x-mediabrowser-token'));
    assert.ok(GATEWAY_PASSTHROUGH_RESPONSE_HEADERS.includes('content-range'));
    assert.ok(GATEWAY_PASSTHROUGH_RESPONSE_HEADERS.includes('accept-ranges'));
    assert.deepEqual(DEFAULT_CIRCUIT_POLICY, {
      failureThreshold: 3,
      openDurationMs: 15_000,
      halfOpenMaxProbes: 1,
    });
  });

  it('freezes CIRCUIT_STATE and validates isCircuitState runtime guard', () => {
    assert.equal(Object.isFrozen(CIRCUIT_STATE), true);
    assert.equal(CIRCUIT_STATE.CLOSED, 'closed');
    assert.equal(CIRCUIT_STATE.OPEN, 'open');
    assert.equal(CIRCUIT_STATE.HALF_OPEN, 'half-open');

    assert.equal(isCircuitState('closed'), true);
    assert.equal(isCircuitState('open'), true);
    assert.equal(isCircuitState('half-open'), true);
    assert.equal(isCircuitState('draining'), false);
    assert.equal(isCircuitState(null), false);
    assert.equal(isCircuitState(42), false);
  });
});
