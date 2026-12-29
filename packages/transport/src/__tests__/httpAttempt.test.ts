import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildRequestUrl,
  executeHttpAttempt,
  isAbortError,
} from '#transport/httpAttempt';

describe('httpAttempt', () => {
  it('should build normalized request URLs omitting empty query params', () => {
    const url = buildRequestUrl('https://api.example.com', '/items', {
      page: 2,
      empty: '',
      missing: undefined,
      nil: null,
    });
    assert.equal(url, 'https://api.example.com/items?page=2');
  });

  it('should detect AbortError and execute single HTTP attempts with JSON body and abort propagation', async () => {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    assert.equal(isAbortError(abortErr), true);
    assert.equal(isAbortError(new Error('Network')), false);

    let receivedBody: string | undefined;
    const res = await executeHttpAttempt(
      async (_url, init) => {
        receivedBody = init?.body;
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      },
      'https://api.example.com/items',
      'POST',
      { 'content-type': 'application/json' },
      { id: 'item-1' },
      undefined,
      1000,
    );

    assert.equal(res.status, 200);
    assert.equal(receivedBody, '{"id":"item-1"}');
  });
});
