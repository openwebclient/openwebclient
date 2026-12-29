import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  isStreamLoadTimeoutError,
  withStreamLoadTimeout,
} from '../timeoutPrimitives.ts';

describe('@openwebclient/primitives/timeout', () => {
  it('should resolve fast promises and reject slow promises with StreamLoadTimeoutError', async () => {
    assert.equal(DEFAULT_STREAM_LOAD_TIMEOUT_MS, 20_000);
    const ok = await withStreamLoadTimeout(Promise.resolve('ready'), 100);
    assert.equal(ok, 'ready');

    await assert.rejects(
      () => withStreamLoadTimeout(new Promise(() => {}), 15),
      (err: unknown) => err instanceof StreamLoadTimeoutError && isStreamLoadTimeoutError(err),
    );
  });
});
