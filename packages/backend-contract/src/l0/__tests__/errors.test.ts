import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ContractError, isContractError, normalizeContractError } from '../errors.ts';

describe('L0 ContractError normalization (#168)', () => {
  it('constructs and serializes ContractError without leaking cause', () => {
    const err = new ContractError({
      code: 'RATE_LIMITED',
      status: 429,
      retryable: true,
      providerId: 'ott-prod',
      correlationId: 'corr-9',
      message: 'Too many requests',
      cause: { internalDetail: 'secret-stack' },
    });

    assert.equal(isContractError(err), true);
    assert.deepEqual(err.toJSON(), {
      code: 'RATE_LIMITED',
      status: 429,
      retryable: true,
      providerId: 'ott-prod',
      correlationId: 'corr-9',
      message: 'Too many requests',
    });
  });

  it('normalizes HttpApiError, generic Error, and unknown primitives deterministically', () => {
    const existing = new ContractError({
      code: 'NOT_FOUND',
      status: 404,
      retryable: false,
      providerId: 'jf',
      correlationId: 'c1',
      message: 'Missing item',
    });
    assert.equal(normalizeContractError(existing, { providerId: 'other' }), existing);

    const httpErr = Object.assign(new Error('Unauthorized'), {
      name: 'HttpApiError',
      status: 401,
      code: 'UNAUTHORIZED',
      domain: 'auth',
      retryable: false,
    });
    const normHttp = normalizeContractError(httpErr, { providerId: 'jf-1', correlationId: 'corr-auth' });
    assert.equal(normHttp.status, 401);
    assert.equal(normHttp.retryable, false);
    assert.equal(normHttp.code, 'UNAUTHORIZED');

    const normUnavailable = normalizeContractError(new Error('Upstream timeout'), {
      providerId: 'jf-1',
      defaultStatus: 503,
    });
    assert.equal(normUnavailable.code, 'UNAVAILABLE');
    assert.equal(normUnavailable.retryable, true);

    const normStr = normalizeContractError('plain failure', { providerId: 'jf-1' });
    assert.equal(normStr.status, 500);
    assert.equal(normStr.message, 'plain failure');
    assert.equal(isContractError({ name: 'Other' }), false);
  });
});
