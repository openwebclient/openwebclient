import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  HttpApiError,
  extractErrorStatus,
  fetchTextWithTimeout,
  isTerminalAuthFailure,
} from '@openwebclient/transport/http';

describe('httpErrors', () => {
  it('should classify terminal 4xx auth errors separately from transient 408/429/5xx outages', () => {
    assert.equal(
      isTerminalAuthFailure(new HttpApiError('revoked', { status: 401, code: 'OTT_HTTP_401', domain: 'OTT', retryable: false })),
      true,
    );

    const rootCause = new Error('upstream 502');
    const errWithCause = new HttpApiError('gateway', {
      status: 502,
      code: 'OTT_HTTP_502',
      domain: 'OTT',
      retryable: true,
      cause: rootCause,
    });
    assert.equal(Object.prototype.hasOwnProperty.call(errWithCause, 'cause'), true);
    assert.equal(errWithCause.cause, rootCause);
    assert.equal(isTerminalAuthFailure({ cause: { status: 403 } }), true);
    assert.equal(extractErrorStatus({ cause: { status: 403 } }), 403);
    assert.equal(isTerminalAuthFailure({ status: 429 }), false);
    assert.equal(isTerminalAuthFailure({ status: 408 }), false);
    assert.equal(isTerminalAuthFailure({ status: 503 }), false);
    assert.equal(isTerminalAuthFailure(new Error('network blip')), false);
  });

  it('should fetch bounded UTF-8 text via fetchTextWithTimeout and return null on non-ok or abort', async () => {
    const okText = await fetchTextWithTimeout('https://cdn.example.com/sub.vtt', {
      fetchImpl: async () => ({ ok: true, text: async () => 'WEBVTT' }),
    });
    assert.equal(okText, 'WEBVTT');

    const failedText = await fetchTextWithTimeout('https://cdn.example.com/missing.vtt', {
      fetchImpl: async () => ({ ok: false, text: async () => '' }),
    });
    assert.equal(failedText, null);
  });
});
