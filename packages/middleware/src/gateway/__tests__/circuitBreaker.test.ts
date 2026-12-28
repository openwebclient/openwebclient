import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createCircuitBreaker } from '../circuitBreaker.ts';

describe('middleware/gateway/circuitBreaker', () => {
  it('transitions closed -> open -> half-open -> closed deterministically', () => {
    let clock = 1000;
    const breaker = createCircuitBreaker(
      { failureThreshold: 2, openDurationMs: 5000, halfOpenMaxProbes: 1 },
      () => clock,
    );

    assert.equal(breaker.getState(), 'closed');
    assert.equal(breaker.canExecute(), true);

    breaker.recordFailure();
    assert.equal(breaker.getState(), 'closed');

    breaker.recordFailure();
    assert.equal(breaker.getState(), 'open');
    assert.equal(breaker.canExecute(), false);

    clock += 4999;
    assert.equal(breaker.canExecute(), false);

    clock += 1;
    assert.equal(breaker.getState(), 'half-open');
    assert.equal(breaker.canExecute(), true);
    assert.equal(breaker.canExecute(), false);

    breaker.recordFailure();
    assert.equal(breaker.getState(), 'open');
    assert.equal(breaker.canExecute(), false);

    clock += 5000;
    assert.equal(breaker.canExecute(), true);
    breaker.recordSuccess();
    assert.equal(breaker.getState(), 'closed');
    assert.equal(breaker.getSnapshot().consecutiveFailures, 0);
  });
});
