import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#device-profiles/enums';
import { getDeviceContext, getIsPlayStationDevice } from '#device-profiles/supportedDevices/playstation/getDeviceContext';

describe('supportedDevices/playstation', () => {
  it('detects PlayStation consoles and sets Cross/Circle gamepad button labels', () => {
    assert.equal(getIsPlayStationDevice({ userAgent: 'PlayStation 5/1.0' }), true);
    assert.equal(getIsPlayStationDevice({ deployedDeviceKey: DeployedDeviceKey.PLAYSTATION }), true);
    assert.equal(getIsPlayStationDevice({ userAgent: 'Xbox' }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.PLAYSTATION);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.CONSOLE);
    assert.equal(ctx.gamepadButtonLabels?.confirm, 'Cross');
  });
});
