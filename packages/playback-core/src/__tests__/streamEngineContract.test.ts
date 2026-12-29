import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  NATIVE_HTML5_STREAM_ENGINE,
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
  type AdaptiveStreamEngine,
} from '#playback-core/streamEngineContract';

describe('streamEngineContract', () => {
  it('detects DASH and HLS manifests by format or extension', () => {
    assert.equal(isAdaptiveManifestUrl('https://cdn.example/live.m3u8'), true);
    assert.equal(isAdaptiveManifestUrl('https://cdn.example/vod.mpd?token=1'), true);
    assert.equal(isAdaptiveManifestUrl('https://cdn.example/stream', 'dash'), true);
    assert.equal(isAdaptiveManifestUrl('https://cdn.example/clip.mp4', 'direct'), false);
  });

  it('rejects registering an engine with an empty id', () => {
    const registry = createStreamEngineRegistry();
    assert.throws(() => registry.register({ id: '', canHandle: () => true, attach: () => null }), TypeError);
  });

  it('selects the highest-priority matching engine and replaces existing engines by id', async () => {
    const calls: string[] = [];
    const customEngine: AdaptiveStreamEngine = {
      id: 'custom-hls',
      canHandle: ({ format }) => format === 'hls',
      attach: async () => {
        calls.push('first');
        return { destroy: () => {} };
      },
    };
    const replacementEngine: AdaptiveStreamEngine = {
      id: 'custom-hls',
      canHandle: ({ format }) => format === 'hls',
      attach: async () => {
        calls.push('replacement');
        return { destroy: () => {} };
      },
    };

    const registry = createStreamEngineRegistry([customEngine]);
    registry.register(replacementEngine);

    assert.deepEqual(registry.listEngines(), ['custom-hls', 'native-html5']);
    assert.equal(registry.selectEngine({ streamUrl: 'a.m3u8', format: 'hls' }).id, 'custom-hls');
    assert.equal(registry.selectEngine({ streamUrl: 'a.mp4', format: 'direct' }).id, NATIVE_HTML5_STREAM_ENGINE.id);

    const video = { src: '', currentTime: 0, duration: 0, playbackRate: 1, load() {} };
    const attached = await registry.attachStream({ videoElement: video, streamUrl: 'a.m3u8', format: 'hls', profile: {} });
    assert.equal(attached.activeEngine, 'custom-hls');
    assert.deepEqual(calls, ['replacement']);
  });
});
