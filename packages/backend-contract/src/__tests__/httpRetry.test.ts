import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  RETRYABLE_HTTP_STATUSES,
  computeBackoffDelayMs,
  defaultSleep,
  parseRetryAfterMs,
} from '#contract/httpRetry';

describe('httpRetry', () => {
  it('should parse numeric Retry-After headers and compute bounded full-jitter exponential backoff', () => {
    assert.equal(RETRYABLE_HTTP_STATUSES.has(429), true);
    assert.equal(RETRYABLE_HTTP_STATUSES.has(503), true);
    assert.equal(RETRYABLE_HTTP_STATUSES.has(401), false);

    assert.equal(parseRetryAfterMs('2.5'), 2500);
    assert.equal(parseRetryAfterMs(null), null);
    assert.equal(parseRetryAfterMs('not-a-date'), null);

    assert.equal(
      computeBackoffDelayMs(2, { baseDelayMs: 200, maxDelayMs: 4000, rng: () => 0.5 }),
      400,
    );
    assert.equal(
      computeBackoffDelayMs(0, { maxDelayMs: 3000, retryAfterHeader: '5' }),
      3000,
    );
  });

  it('should resolve defaultSleep promptly', async () => {
    await defaultSleep(1);
    assert.ok(true);
  });
});
