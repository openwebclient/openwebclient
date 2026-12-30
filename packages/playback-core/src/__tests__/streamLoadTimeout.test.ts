import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  isStreamLoadTimeoutError,
  withStreamLoadTimeout,
} from '#playback-core/streamLoadTimeout';
import { createStreamEngineRegistry, type AdaptiveStreamEngine } from '#playback-core/streamEngineContract';
import { attachStreamToVideo } from '#playback-core/streamLoader';

describe('streamLoadTimeout', () => {
  it('exports default 20_000ms budget and settles normally before deadline', async () => {
    assert.equal(DEFAULT_STREAM_LOAD_TIMEOUT_MS, 20_000);
    const result = await withStreamLoadTimeout(Promise.resolve('ready'), 50);
    assert.equal(result, 'ready');
  });

  it('rejects with StreamLoadTimeoutError when task exceeds timeoutMs', async () => {
    const never = new Promise<string>(() => undefined);
    await assert.rejects(
      () => withStreamLoadTimeout(never, 10),
      (err: unknown) => isStreamLoadTimeoutError(err) && err instanceof StreamLoadTimeoutError && err.timeoutMs === 10,
    );
  });

  it('propagates original error when task rejects before timeoutMs', async () => {
    const failing = Promise.reject(new Error('network-down'));
    await assert.rejects(
      () => withStreamLoadTimeout(failing, 50),
      (err: unknown) => !isStreamLoadTimeoutError(err) && err instanceof Error && err.message === 'network-down',
    );
  });

  it('disables timeout guard when timeoutMs is non-positive or non-finite', async () => {
    const p1 = Promise.resolve(1);
    const p2 = Promise.resolve(2);
    const p3 = Promise.resolve(3);
    assert.equal(withStreamLoadTimeout(p1, 0), p1);
    assert.equal(withStreamLoadTimeout(p2, -5), p2);
    assert.equal(withStreamLoadTimeout(p3, Number.POSITIVE_INFINITY), p3);
    assert.equal(await p1, 1);
  });

  it('identifies StreamLoadTimeoutError instances and duck-typed errors', () => {
    assert.equal(isStreamLoadTimeoutError(new StreamLoadTimeoutError(100)), true);
    const duck = Object.assign(new Error('timed out'), { name: 'StreamLoadTimeoutError' });
    assert.equal(isStreamLoadTimeoutError(duck), true);
    assert.equal(isStreamLoadTimeoutError(new Error('other')), false);
    assert.equal(isStreamLoadTimeoutError(null), false);
  });

  it('rethrows StreamLoadTimeoutError from registry/attachStreamToVideo without falling back to native-html5', async () => {
    let nativeCalled = false;
    const video = { src: '', currentTime: 0, duration: 0, playbackRate: 1, load() { nativeCalled = true; } };
    const hangingEngine: AdaptiveStreamEngine = {
      id: 'hanging-shaka',
      canHandle: () => true,
      attach: () => new Promise(() => undefined),
    };

    const registry = createStreamEngineRegistry([hangingEngine]);
    await assert.rejects(
      () =>
        attachStreamToVideo({
          videoElement: video,
          streamUrl: 'https://cdn.example/master.m3u8',
          format: 'hls',
          profile: {},
          engines: [hangingEngine],
          loadTimeoutMs: 10,
        }),
      (err: unknown) => isStreamLoadTimeoutError(err),
    );
    assert.equal(nativeCalled, false);

    const timeoutEngine: AdaptiveStreamEngine = {
      id: 'timeout-throws',
      canHandle: () => true,
      attach: async () => {
        throw new StreamLoadTimeoutError(15);
      },
    };
    const r2 = createStreamEngineRegistry([timeoutEngine]);
    await assert.rejects(
      () => r2.attachStream({ videoElement: video, streamUrl: 'a.mpd', format: 'dash', profile: {} }),
      (err: unknown) => isStreamLoadTimeoutError(err),
    );
    assert.equal(nativeCalled, false);
    assert.deepEqual(registry.listEngines(), ['hanging-shaka', 'native-html5']);
  });
});
