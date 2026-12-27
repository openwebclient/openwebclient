import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_LIVE_ORIGIN_URL,
  DEFAULT_POLL_ATTEMPTS,
  DEFAULT_POLL_INTERVAL_MS,
  readExpectedSha,
  resolveChromeCandidates,
} from '../defaults.ts';

describe('scripts/config/defaults', () => {
  it('provides expected live-origin defaults and reads env overrides cleanly', () => {
    assert.equal(DEFAULT_LIVE_ORIGIN_URL, 'https://openwebclient.github.io/openwebclient');
    assert.equal(DEFAULT_POLL_ATTEMPTS, 12);
    assert.equal(DEFAULT_POLL_INTERVAL_MS, 5000);

    assert.equal(readExpectedSha({}), '');
    assert.equal(readExpectedSha({ EXPECTED_SHA: 'deadbeef' }), 'deadbeef');

    const defaultCandidates = resolveChromeCandidates({});
    assert.ok(defaultCandidates.includes('/usr/bin/google-chrome'));

    const customCandidates = resolveChromeCandidates({ CHROME_PATH: '/custom/chrome' });
    assert.equal(customCandidates[0], '/custom/chrome');
  });
});
