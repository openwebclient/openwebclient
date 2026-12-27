import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDeviceContext, detectTargetPlatform } from '#src/deviceContext';
import { CLIENT_CLASSES, DeployedDeviceKey } from '#src/enums';
import { PLATFORM_PROFILES } from '#src/profiles';

describe('createDeviceContext & PLATFORM_PROFILES', () => {
  it('supports all 14 canonical client targets across browser, smart-tv, and console classes', () => {
    const targets = Object.keys(PLATFORM_PROFILES);
    assert.equal(targets.length, 14);

    for (const targetId of targets) {
      const ctx = createDeviceContext({ targetId });
      assert.equal(ctx.targetId, targetId);
      assert.ok(['browser', 'smart-tv', 'console'].includes(ctx.clientClass));
      assert.equal(typeof ctx.playbackProfile.maxBitrateKbps, 'number');
    }
  });

  it('detects Smart TV, Firebolt/Vewd/FetchTV/Claro, and console targets from user agent strings and runtime globals', () => {
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 SMART-TV; Tizen 6.5' }), DeployedDeviceKey.TIZEN);
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 Web0S; Linux/SmartTV' }), DeployedDeviceKey.WEBOS);
    assert.equal(detectTargetPlatform({ userAgent: 'VIDAA/6.0 Hisense' }), DeployedDeviceKey.VIDAA);
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 Firebolt/1.0' }), 'firebolt');
    assert.equal(detectTargetPlatform({ runtimeGlobal: { __firebolt: {} } }), 'firebolt');
    assert.equal(detectTargetPlatform({ userAgent: 'Vewd Core 4.18 SmartTV' }), 'vewd');
    assert.equal(detectTargetPlatform({ userAgent: 'FetchTV STB 3.2' }), 'fetchtv');
    assert.equal(detectTargetPlatform({ userAgent: 'Claro TV Box 2.0' }), 'claro');
    assert.equal(detectTargetPlatform({ userAgent: 'PlayStation 5' }), DeployedDeviceKey.PLAYSTATION);
    assert.equal(detectTargetPlatform({ userAgent: 'Xbox Series X' }), DeployedDeviceKey.XBOX);
    assert.equal(detectTargetPlatform({ userAgent: 'Mozilla/5.0 Macintosh' }), DeployedDeviceKey.DESKTOP_WEB);

    const vewd = createDeviceContext({ targetId: 'vewd' });
    assert.equal(vewd.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(vewd.isAnOldDevice, true);
    assert.equal(vewd.playbackProfile.lowMemoryMode, true);

    const firebolt = createDeviceContext({ targetId: 'firebolt' });
    assert.equal(firebolt.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(firebolt.manufacturer, 'Comcast / RDK');
  });
});
