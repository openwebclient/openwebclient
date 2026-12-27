import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PUBLIC_SHAKA_DEMO_STREAMS,
  SAMPLE_ASS_SUBTITLE_TRACK,
  createLazyJassubBridge,
} from '#src/jellyfin/lazyJassubLoader';

describe('createLazyJassubBridge', () => {
  it('exposes demo stream descriptors and falls back cleanly when WASM loader is absent', async () => {
    assert.ok(PUBLIC_SHAKA_DEMO_STREAMS.length >= 2);
    assert.match(SAMPLE_ASS_SUBTITLE_TRACK, /\\an8/);

    const fallback = await createLazyJassubBridge();
    assert.equal(fallback.backend, 'dom-fallback');

    let tracksLoaded = 0;
    let disposed = 0;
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
          loadConstructor: async () => FakeJassub,
        },
      ],
    );
    assert.equal(bridge.backend, 'wasm-libass');
    assert.equal(bridge.loadAssTrack(SAMPLE_ASS_SUBTITLE_TRACK), true);
    assert.equal(tracksLoaded, 1);
    bridge.destroy();
    assert.equal(disposed, 1);
  });
});
