import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { DeployedDeviceKey } from '#device-profiles/enums';
import {
  getCurrentDeviceContext,
  resolveDeviceContextKey,
} from '#device-profiles/supportedDevices/getCurrentDeviceContext';

describe('supportedDevices/getCurrentDeviceContext', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('detects platforms cleanly by user-agent, runtime API, or explicit target key', () => {
    assert.equal(resolveDeviceContextKey({ userAgent: 'Mozilla/5.0 SMART-TV; Tizen 6.0' }), DeployedDeviceKey.TIZEN);
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { webOS: {} } }), DeployedDeviceKey.WEBOS);
    assert.equal(resolveDeviceContextKey({ userAgent: 'PlayStation 5/1.0' }), DeployedDeviceKey.PLAYSTATION);
    assert.equal(resolveDeviceContextKey({ userAgent: 'Xbox Series X' }), DeployedDeviceKey.XBOX);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.VIDAA }), DeployedDeviceKey.VIDAA);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.VIZIO }), DeployedDeviceKey.VIZIO);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.SKY }), DeployedDeviceKey.SKY);
    assert.equal(resolveDeviceContextKey({ deployedDeviceKey: DeployedDeviceKey.TITANOS }), DeployedDeviceKey.TITANOS);
    assert.equal(resolveDeviceContextKey({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' }), DeployedDeviceKey.MOBILE_WEB);
    assert.equal(resolveDeviceContextKey({}), DeployedDeviceKey.DESKTOP_WEB);
  });

  it('spreads safe defaults, sets low-spec profile on Tizen 4.0, and survives script errors silently', async () => {
    const warnSpy = mock.method(console, 'warn', () => {});
    const ctx = await getCurrentDeviceContext({
      deployedDeviceKey: DeployedDeviceKey.TIZEN,
      userAgent: 'SMART-TV; Tizen 4.0',
      loadScripts: async () => {
        throw new Error('simulated vendor script failure');
      },
    });

    assert.equal(ctx.targetId, DeployedDeviceKey.TIZEN);
    assert.equal(ctx.isAnOldDevice, true);
    assert.equal(ctx.playbackProfile.lowMemoryMode, true);
    assert.equal(ctx.safeAreaInsetPx >= 0, true);
    assert.equal(warnSpy.mock.callCount(), 1);
  });

  it('detects VIDAA, Vizio, Firebolt, and TitanOS via mock runtimeGlobals and user-agents', async () => {
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { VIDAA: {} } }), DeployedDeviceKey.VIDAA);
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { Hisense_GetFirmWareVersion: () => '1.0' } }), DeployedDeviceKey.VIDAA);
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { VIZIO: {} } }), DeployedDeviceKey.VIZIO);
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { __firebolt: {} } }), DeployedDeviceKey.FIREBOLT);
    assert.equal(resolveDeviceContextKey({ userAgent: 'Mozilla/5.0 TitanOS/1.0' }), DeployedDeviceKey.TITANOS);
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { PalmSystem: {} } }), DeployedDeviceKey.WEBOS);
    assert.equal(resolveDeviceContextKey({ runtimeGlobal: { tizen: {} } }), DeployedDeviceKey.TIZEN);

    const firebolt = await getCurrentDeviceContext({ runtimeGlobal: { __firebolt: {} } });
    assert.equal(firebolt.targetId, DeployedDeviceKey.FIREBOLT);
    assert.equal(firebolt.playbackProfile.maxBitrateKbps, 10000);
    assert.equal(firebolt.safeAreaInsetPx, 40);

    const vidaa = await getCurrentDeviceContext({ runtimeGlobal: { VIDAA: {} } });
    assert.equal(vidaa.targetId, DeployedDeviceKey.VIDAA);
    assert.equal(vidaa.isAnOldDevice, true);
    assert.equal(vidaa.playbackProfile.lowMemoryMode, true);
  });
});
