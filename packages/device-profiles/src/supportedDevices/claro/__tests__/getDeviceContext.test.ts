import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#device-profiles/enums';
import { getDeviceContext, getIsClaroDevice } from '#device-profiles/supportedDevices/claro/getDeviceContext';

describe('supportedDevices/claro', () => {
  it('detects Claro set-top boxes and builds low-spec Smart TV context', () => {
    assert.equal(getIsClaroDevice({ userAgent: 'Claro TV Box 2.0' }), true);
    assert.equal(getIsClaroDevice({ deployedDeviceKey: DeployedDeviceKey.CLARO }), true);
    assert.equal(getIsClaroDevice({ userAgent: 'Desktop' }), false);

    const ctx = getDeviceContext({ runtimeGlobal: { innerWidth: 1280, innerHeight: 720 } });
    assert.equal(ctx.targetId, DeployedDevice.CLARO);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.isAnOldDevice, true);
    assert.equal(ctx.screenWidth, 1280);
  });
});
