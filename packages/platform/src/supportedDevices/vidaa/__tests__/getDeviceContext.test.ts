import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice } from '#src/enums';
import { getDeviceContext } from '#src/supportedDevices/vidaa/getDeviceContext';

describe('supportedDevices/vidaa/getDeviceContext', () => {
  it('builds Hisense VIDAA low-spec Smart TV context', () => {
    const ctx = getDeviceContext({ runtimeGlobal: { innerWidth: 1920, innerHeight: 1080 } });
    assert.equal(ctx.targetId, DeployedDevice.VIDAA);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.manufacturer, 'Hisense');
    assert.equal(ctx.isAnOldDevice, true);
  });
});
