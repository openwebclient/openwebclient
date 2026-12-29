import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice } from '#device-profiles/enums';
import { getDeviceContext } from '#device-profiles/supportedDevices/default/getDeviceContext';

describe('supportedDevices/default/getDeviceContext', () => {
  it('returns desktop-web baseline DeviceContext with measured screen size', () => {
    const ctx = getDeviceContext({ runtimeGlobal: { innerWidth: 1440, innerHeight: 900 } });
    assert.equal(ctx.targetId, DeployedDevice.DESKTOP_WEB);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.BROWSER);
    assert.equal(ctx.screenWidth, 1440);
    assert.equal(ctx.screenHeight, 900);
  });
});
