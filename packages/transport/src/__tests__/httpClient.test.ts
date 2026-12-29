import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  HttpApiError,
  createJsonHttpClient,
  type FetchLike,
} from '#transport/httpClient';

function makeHeaders(entries: Record<string, string> = {}): { get(name: string): string | null } {
  return {
    get: (name: string) => entries[name] ?? entries[name.toLowerCase()] ?? null,
  };
}

describe('createJsonHttpClient', () => {
  it('should serialize query params, inject headers, parse JSON, and surface HTTP errors', async () => {
    const calls: Array<{ url: string; init?: Parameters<FetchLike>[1] }> = [];
    const sut = createJsonHttpClient({
      origin: 'https://api.example.com/',
      getHeaders: () => ({ 'X-Test': '1' }),
      fetchImpl: async (url, init) => {
        calls.push(init !== undefined ? { url, init } : { url });
        if (url.includes('/fail')) {
          return { ok: false, status: 503, headers: makeHeaders(), json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          headers: makeHeaders({ 'content-type': 'application/json' }),
          json: async () => ({ status: 'ok' }),
        };
      },
    });

    const data = await sut('GET', '/health', { query: { page: 2 } });
    assert.deepEqual(data, { status: 'ok' });
    assert.equal(calls[0]?.url, 'https://api.example.com/health?page=2');
    assert.equal(calls[0]?.init?.headers?.['X-Test'], '1');

    await assert.rejects(() => sut('GET', '/fail'), /503/);
  });

  it('should throw domain-distinguishable HttpApiError and abort without retrying when signal is aborted', async () => {
    let attempts = 0;
    const ac = new AbortController();
    ac.abort();

    const sut = createJsonHttpClient({
      origin: 'https://api.example.com',
      errorPrefix: 'CATALOG',
      maxRetries: 3,
      fetchImpl: async (_url, init) => {
        attempts += 1;
        if (init?.signal?.aborted) {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          throw err;
        }
        return { ok: true, status: 200, json: async () => ({}) };
      },
    });

    await assert.rejects(
      () => sut('GET', '/items', { signal: ac.signal }),
      (err) => {
        assert.ok(err instanceof HttpApiError);
        assert.equal(err.domain, 'CATALOG');
        assert.equal(err.code, 'CATALOG_ABORTED');
        assert.equal(err.retryable, false);
        assert.ok(err.cause instanceof Error);
        return true;
      },
    );
    assert.equal(attempts, 1);
  });
});
