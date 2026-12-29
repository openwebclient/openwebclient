import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createShakaStreamEngine } from '#playback-driver-shaka/createShakaStreamEngine';

describe('createShakaStreamEngine', () => {
  it('identifies adaptive DASH/HLS manifests and attaches via injected shakaModule', async () => {
    class FakePlayer {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure() {}
      async load() {}
      addEventListener() {}
      removeEventListener() {}
      async destroy() {}
    }

    const engine = createShakaStreamEngine({ shakaModule: { Player: FakePlayer } });
    assert.equal(engine.id, 'shaka');
    assert.equal(engine.canHandle({ streamUrl: 'https://cdn/master.m3u8' }), true);
    assert.equal(engine.canHandle({ streamUrl: 'https://cdn/clip.mp4', format: 'direct' }), false);

    const adapter = await engine.attach({
      videoElement: { src: '', currentTime: 0, duration: 0, playbackRate: 1 },
      streamUrl: 'https://cdn/master.mpd',
      profile: {},
    });
    assert.ok(adapter);
    await adapter?.destroy?.();
  });
});
