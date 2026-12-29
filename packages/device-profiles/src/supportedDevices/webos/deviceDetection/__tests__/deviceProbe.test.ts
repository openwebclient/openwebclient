import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DeployedDeviceKey } from '#device-profiles/enums';
import { getIsWebOSDevice } from '#device-profiles/supportedDevices/webos/deviceDetection/deviceProbe';

describe('supportedDevices/webos/deviceDetection/deviceProbe', () => {
  it('combines key, runtime API, and user-agent probes for webOS detection', () => {
    assert.equal(getIsWebOSDevice({ deployedDeviceKey: DeployedDeviceKey.WEBOS }), true);
    assert.equal(getIsWebOSDevice({ runtimeGlobal: { webOS: {} } }), true);
    assert.equal(getIsWebOSDevice({ userAgent: 'Mozilla/5.0 Web0S; Linux/SmartTV' }), true);
    assert.equal(getIsWebOSDevice({ userAgent: 'Desktop', runtimeGlobal: {} }), false);
  });
});
