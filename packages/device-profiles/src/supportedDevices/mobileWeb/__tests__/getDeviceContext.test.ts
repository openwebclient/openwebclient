import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#device-profiles/enums';
import { getDeviceContext, getIsMobileWebDevice } from '#device-profiles/supportedDevices/mobileWeb/getDeviceContext';

describe('supportedDevices/mobileWeb', () => {
  it('detects mobile browsers via UA or maxTouchPoints and builds touch-enabled browser context', () => {
    assert.equal(getIsMobileWebDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' }), true);
    assert.equal(getIsMobileWebDevice({ maxTouchPoints: 5 }), true);
    assert.equal(getIsMobileWebDevice({ deployedDeviceKey: DeployedDeviceKey.MOBILE_WEB }), true);
    assert.equal(getIsMobileWebDevice({ userAgent: 'Mozilla/5.0 Macintosh', maxTouchPoints: 0 }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.MOBILE_WEB);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.BROWSER);
    assert.equal(ctx.supportsTouch, true);
  });
});
