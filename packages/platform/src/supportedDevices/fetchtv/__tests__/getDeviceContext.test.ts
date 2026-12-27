import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#src/enums';
import { getDeviceContext, getIsFetchTvDevice } from '#src/supportedDevices/fetchtv/getDeviceContext';

describe('supportedDevices/fetchtv', () => {
  it('detects FetchTV STBs and builds Smart TV context', () => {
    assert.equal(getIsFetchTvDevice({ userAgent: 'FetchTV STB 3.2' }), true);
    assert.equal(getIsFetchTvDevice({ deployedDeviceKey: DeployedDeviceKey.FETCHTV }), true);
    assert.equal(getIsFetchTvDevice({ userAgent: 'Desktop' }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.FETCHTV);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.safeAreaInsetPx, 36);
  });
});
