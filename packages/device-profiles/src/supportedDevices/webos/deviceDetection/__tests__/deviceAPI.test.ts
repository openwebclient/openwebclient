import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getIsWebOSAPIPresent } from '#device-profiles/supportedDevices/webos/deviceDetection/deviceAPI';

describe('supportedDevices/webos/deviceDetection/deviceAPI', () => {
  it('detects global webOS and PalmSystem namespaces', () => {
    assert.equal(getIsWebOSAPIPresent({ webOS: {} }), true);
    assert.equal(getIsWebOSAPIPresent({ PalmSystem: {} }), true);
    assert.equal(getIsWebOSAPIPresent({}), false);
  });
});
