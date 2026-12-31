import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatMixedContentGuidance, isMixedContentIpOrigin } from '../mixedContentGuard.ts';

describe('mixedContentGuard', () => {
  it('flags insecure http non-loopback origins on https pages and allows https or loopback', () => {
    assert.equal(isMixedContentIpOrigin('http://192.168.1.42:8096', 'https:'), true);
    assert.equal(isMixedContentIpOrigin('http://jellyfin.local:8096', 'https:'), true);
    assert.equal(isMixedContentIpOrigin('http://localhost:8096', 'https:'), false);
    assert.equal(isMixedContentIpOrigin('http://127.0.0.1:8096', 'https:'), false);
    assert.equal(isMixedContentIpOrigin('https://192.168.1.42:8920', 'https:'), false);
    assert.equal(isMixedContentIpOrigin('http://192.168.1.42:8096', 'http:'), false);
    assert.match(formatMixedContentGuidance('http://192.168.1.42:8096'), /http:\/\/localhost/);
  });
});
