import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getIsTizenAPIPresent,
  getIsTizenWebAPIPresent,
} from '#device-profiles/supportedDevices/tizen/deviceDetection/deviceAPI';

describe('supportedDevices/tizen/deviceDetection/deviceAPI', () => {
  it('detects global tizen and webapis namespaces', () => {
    assert.equal(getIsTizenAPIPresent({ tizen: {} }), true);
    assert.equal(getIsTizenAPIPresent({}), false);
    assert.equal(getIsTizenWebAPIPresent({ webapis: {} }), true);
    assert.equal(getIsTizenWebAPIPresent(null), false);
  });
});
