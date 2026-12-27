import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#src/enums';
import { getDeviceContext, getIsXboxDevice } from '#src/supportedDevices/xbox/getDeviceContext';

describe('supportedDevices/xbox', () => {
  it('detects Xbox consoles and sets A/B gamepad button labels', () => {
    assert.equal(getIsXboxDevice({ userAgent: 'Xbox Series X' }), true);
    assert.equal(getIsXboxDevice({ deployedDeviceKey: DeployedDeviceKey.XBOX }), true);
    assert.equal(getIsXboxDevice({ userAgent: 'PlayStation' }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.XBOX);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.CONSOLE);
    assert.equal(ctx.gamepadButtonLabels?.confirm, 'A');
  });
});
