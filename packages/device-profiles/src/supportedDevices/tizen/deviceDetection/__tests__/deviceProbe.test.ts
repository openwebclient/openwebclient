import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DeployedDeviceKey } from '#device-profiles/enums';
import { getIsTizenDevice } from '#device-profiles/supportedDevices/tizen/deviceDetection/deviceProbe';

describe('supportedDevices/tizen/deviceDetection/deviceProbe', () => {
  it('combines key, runtime API, and user-agent probes for Tizen detection', () => {
    assert.equal(getIsTizenDevice({ deployedDeviceKey: DeployedDeviceKey.TIZEN }), true);
    assert.equal(getIsTizenDevice({ runtimeGlobal: { tizen: {} } }), true);
    assert.equal(getIsTizenDevice({ userAgent: 'Mozilla/5.0 SMART-TV; Tizen 6.0' }), true);
    assert.equal(getIsTizenDevice({ userAgent: 'Mozilla/5.0 Macintosh', runtimeGlobal: {} }), false);
  });
});
