import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getIsTizen3UserAgent,
  getIsTizen4UserAgent,
  getIsTizenUserAgent,
} from '#device-profiles/supportedDevices/tizen/deviceDetection/userAgent';

describe('supportedDevices/tizen/deviceDetection/userAgent', () => {
  it('matches Tizen base, Tizen 3, and Tizen 4.0 user-agent tokens', () => {
    assert.equal(getIsTizenUserAgent('SMART-TV; Tizen 6.5'), true);
    assert.equal(getIsTizen3UserAgent('SMART-TV; Tizen 3.0'), true);
    assert.equal(getIsTizen4UserAgent('SMART-TV; Tizen 4.0'), true);
    assert.equal(getIsTizen4UserAgent('SMART-TV; Tizen 6.5'), false);
    assert.equal(getIsTizenUserAgent('Desktop Safari'), false);
  });
});
