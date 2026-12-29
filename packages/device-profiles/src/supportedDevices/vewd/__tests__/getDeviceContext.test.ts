import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#device-profiles/enums';
import { getDeviceContext, getIsVewdDevice } from '#device-profiles/supportedDevices/vewd/getDeviceContext';

describe('supportedDevices/vewd', () => {
  it('detects Vewd OS TVs and builds low-spec Smart TV context', () => {
    assert.equal(getIsVewdDevice({ userAgent: 'Vewd Core 4.18 SmartTV' }), true);
    assert.equal(getIsVewdDevice({ deployedDeviceKey: DeployedDeviceKey.VEWD }), true);
    assert.equal(getIsVewdDevice({ userAgent: 'Desktop' }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.VEWD);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.isAnOldDevice, true);
  });
});
