import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { attachStreamToVideo } from '#playback-core/streamLoader';
import type { AdaptiveStreamEngine } from '#playback-core/streamEngineContract';

describe('attachStreamToVideo', () => {
  it('falls back deterministically to native-html5 when a matching adaptive engine throws', async () => {
    let loaded = false;
    const video = { src: '', currentTime: 0, duration: 0, playbackRate: 1, load() { loaded = true; } };
    const failingEngine: AdaptiveStreamEngine = {
      id: 'mock-adaptive',
      canHandle: () => true,
      attach: async () => {
        throw new Error('adaptive engine unavailable');
      },
    };

    const attached = await attachStreamToVideo({
      videoElement: video,
      streamUrl: 'https://cdn.example/master.mpd',
      format: 'dash',
      profile: {},
      engines: [failingEngine],
    });

    assert.equal(attached.activeEngine, 'native-html5');
    assert.equal(attached.adapter, null);
    assert.equal(video.src, 'https://cdn.example/master.mpd');
    assert.equal(loaded, true);
  });

  it('wires dashFactory and hlsFactory when provided', async () => {
    const video = { src: '', currentTime: 0, duration: 0, playbackRate: 1, load() {} };
    const dashRes = await attachStreamToVideo({
      videoElement: video,
      streamUrl: 'https://cdn.example/a.mpd',
      format: 'dash',
      profile: {},
      dashFactory: async () => ({ destroy: () => {} }),
    });
    assert.equal(dashRes.activeEngine, 'dash');

    const hlsRes = await attachStreamToVideo({
      videoElement: video,
      streamUrl: 'https://cdn.example/a.m3u8',
      format: 'hls',
      profile: {},
      hlsFactory: async () => ({ destroy: () => {} }),
    });
    assert.equal(hlsRes.activeEngine, 'hls');
  });
});
