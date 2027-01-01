import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PUBLIC_SHAKA_DEMO_STREAMS,
  SAMPLE_ASS_SUBTITLE_TRACK,
  createLazyJassubBridge,
  createLazyJassubLoader,
} from '#src/lazyJassubLoader';

describe('createLazyJassubBridge & createLazyJassubLoader', () => {
  it('exposes demo stream descriptors and falls back cleanly when WASM loader is absent', async () => {
    assert.ok(PUBLIC_SHAKA_DEMO_STREAMS.length >= 2);
    assert.match(SAMPLE_ASS_SUBTITLE_TRACK, /\\an8/);

    const fallback = await createLazyJassubBridge();
    assert.equal(fallback.backend, 'dom-fallback');

    let tracksLoaded = 0;
    let disposed = 0;
    let fontsFreed = 0;
    class FakeJassub {
      setTrack() { tracksLoaded += 1; }
      destroy() { disposed += 1; }
    }

    const bridge: Awaited<ReturnType<typeof createLazyJassubBridge>> = await Reflect.apply(
      createLazyJassubBridge,
      undefined,
      [
        {
          video: {},
          workerUrl: '/vendor/jassub-worker.js',
          wasmUrl: '/vendor/jassub-worker.wasm',
          fonts: ['/fonts/DejaVuSans.ttf'],
          onDispose: () => { fontsFreed += 1; },
          loadConstructor: async () => FakeJassub,
        },
      ],
    );
    assert.equal(bridge.backend, 'wasm-libass');
    assert.equal(bridge.loadAssTrack(SAMPLE_ASS_SUBTITLE_TRACK), true);
    assert.equal(tracksLoaded, 1);
    bridge.destroy();
    bridge.destroy();
    assert.equal(disposed, 1);
    assert.equal(fontsFreed, 1);
  });

  it('skips WASM loading in Smart TV lowMemoryMode and coalesces/retries lazy loader calls', async () => {
    let loaderCalls = 0;
    const tvFallback = await Reflect.apply(createLazyJassubBridge, undefined, [
      {
        video: {},
        lowMemoryMode: true,
        loadConstructor: async () => {
          loaderCalls += 1;
          return null;
        },
      },
    ]);
    assert.equal(tvFallback.backend, 'dom-fallback');
    assert.equal(loaderCalls, 0);

    let attempts = 0;
    class FakeJassub {
      setTrack() {}
      destroy() {}
    }
    const loader = createLazyJassubLoader(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('transient network error');
      return FakeJassub;
    });

    assert.equal(await loader.load(), null);
    assert.equal(loader.isLoaded(), false);

    const [first, second] = await Promise.all([loader.load(), loader.load()]);
    assert.equal(first, FakeJassub);
    assert.equal(second, FakeJassub);
    assert.equal(attempts, 2);
    assert.equal(loader.isLoaded(), true);

    loader.reclaim();
    assert.equal(loader.isLoaded(), false);
  });
});
