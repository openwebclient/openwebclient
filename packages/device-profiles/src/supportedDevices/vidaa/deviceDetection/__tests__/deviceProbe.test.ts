import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DeployedDeviceKey } from '#device-profiles/enums';
import { getIsVidaaDevice } from '#device-profiles/supportedDevices/vidaa/deviceDetection/deviceProbe';

describe('supportedDevices/vidaa/deviceDetection/deviceProbe', () => {
  it('combines key, runtime API, and user-agent probes for VIDAA detection', () => {
    assert.equal(getIsVidaaDevice({ deployedDeviceKey: DeployedDeviceKey.VIDAA }), true);
    assert.equal(getIsVidaaDevice({ runtimeGlobal: { VIDAA: {} } }), true);
    assert.equal(getIsVidaaDevice({ userAgent: 'VIDAA/6.0 Hisense' }), true);
    assert.equal(getIsVidaaDevice({ userAgent: 'Desktop', runtimeGlobal: {} }), false);
  });
});
