import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getIsWebOSUserAgent } from '#device-profiles/supportedDevices/webos/deviceDetection/userAgent';

describe('supportedDevices/webos/deviceDetection/userAgent', () => {
  it('matches webos and web0s user-agent strings', () => {
    assert.equal(getIsWebOSUserAgent('LG SmartTV webOS'), true);
    assert.equal(getIsWebOSUserAgent('Mozilla/5.0 Web0S; Linux/SmartTV'), true);
    assert.equal(getIsWebOSUserAgent('Desktop Chrome'), false);
  });
});
