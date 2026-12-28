import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  RETRYABLE_HTTP_STATUSES,
  computeBackoffDelayMs,
  defaultSleep,
  fetchTextWithTimeout,
  parseRetryAfterMs,
} from '../httpPrimitives.ts';

describe('primitives/httpPrimitives', () => {
  it('computes retry backoff and parses Retry-After values deterministically', async () => {
    assert.equal(RETRYABLE_HTTP_STATUSES.has(503), true);
    assert.equal(parseRetryAfterMs('2'), 2000);
    assert.equal(computeBackoffDelayMs(0, { retryAfterHeader: '1', maxDelayMs: 4000 }), 1000);
    assert.equal(computeBackoffDelayMs(2, { baseDelayMs: 100, maxDelayMs: 4000, rng: () => 0.5 }), 200);
    await defaultSleep(0);
  });

  it('fetches UTF-8 text and returns null on non-ok or thrown errors', async () => {
    const okText = await fetchTextWithTimeout('https://example.invalid/vtt', {
      fetchImpl: async () => ({ ok: true, text: async () => 'WEBVTT' }),
    });
    const badText = await fetchTextWithTimeout('https://example.invalid/vtt', {
      fetchImpl: async () => ({ ok: false, text: async () => '' }),
    });
    const emptyUrl = await fetchTextWithTimeout('');

    assert.equal(okText, 'WEBVTT');
    assert.equal(badText, null);
    assert.equal(emptyUrl, null);
  });
});
