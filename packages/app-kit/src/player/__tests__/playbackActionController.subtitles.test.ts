import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPlaybackActionController } from '../playbackActionController.ts';

describe('app-kit/player/playbackActionController (subtitle fallback & burn-in)', () => {
  it('forwards subtitleFallbackUrls and subtitleRequiresServerBurnIn into player.load and loadMedia on initial play', async () => {
    let loadedOpts: Record<string, unknown> | null = null;
    let playerPlaybackInfo: Record<string, unknown> | null = null;
    const item = {
      id: 'sub-fallback-1',
      title: 'Fallback & Burn-In Test',
      streamUrl: 'https://jf.local/Videos/sub-fallback-1/stream?Static=true',
      streamFormat: 'direct',
      durationSec: 1200,
    };

    const makeController = (resolved: Record<string, unknown>) =>
      createPlaybackActionController({
        defaultSource: 'details',
        navigate: () => {},
        notify: () => {},
        feedback: { begin: () => true, settle: () => {}, fail: () => {} },
        getDeviceContext: () => ({ profile: 'desktop' }),
        eventBus: {},
        getActiveItems: () => [item],
        setActivePlayingItem: () => {},
        getPlayer: () => ({
          load: (_loaded, opts) => {
            const record = opts as { playbackInfo?: Record<string, unknown> } | undefined;
            playerPlaybackInfo = record?.playbackInfo ?? null;
          },
        }),
        setStreamLoaded: () => {},
        ensurePlayerMounted: async () => ({
          loadMedia: async (opts) => {
            loadedOpts = { ...opts };
            return true;
          },
        }),
        renderState: () => {},
        resolvePlaybackInfo: async () => resolved,
      });

    await makeController({
      subtitlesUrl: 'https://jf.local/Stream.vtt',
      subtitleFallbackUrls: ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.srt'],
      subtitleRequiresServerBurnIn: false,
    })(item);
    assert.deepEqual(loadedOpts?.['subtitleFallbackUrls'], ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.srt']);
    assert.equal(loadedOpts?.['subtitleRequiresServerBurnIn'], false);
    assert.deepEqual(playerPlaybackInfo?.['subtitleFallbackUrls'], ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.srt']);
    assert.equal(playerPlaybackInfo?.['subtitleRequiresServerBurnIn'], false);

    await makeController({
      subtitleTrackDescriptors: [{
        id: 'pgs-1',
        language: 'ja',
        label: 'Japanese PGS',
        codec: 'pgssub',
        fallbackUrls: [],
        requiresServerBurnIn: true,
        default: true,
      }],
    })(item);
    assert.deepEqual(loadedOpts?.['subtitleFallbackUrls'], []);
    assert.equal(loadedOpts?.['subtitleRequiresServerBurnIn'], true);
    assert.deepEqual(playerPlaybackInfo?.['subtitleFallbackUrls'], []);
    assert.equal(playerPlaybackInfo?.['subtitleRequiresServerBurnIn'], true);
  });

  it('forwards jassubWorkerUrl, jassubWasmUrl, and jassubLoader into mounted.loadMedia', async () => {
    let loadedOpts: Record<string, unknown> | null = null;
    const item = {
      id: 'ass-1',
      title: 'ASS Forwarding Test',
      streamUrl: 'https://jf.local/Videos/ass-1/stream?Static=true',
      streamFormat: 'direct',
      durationSec: 1200,
    };
    const jassubLoader = async () => null;
    const controller = createPlaybackActionController({
      defaultSource: 'details',
      navigate: () => {},
      notify: () => {},
      feedback: { begin: () => true, settle: () => {}, fail: () => {} },
      getDeviceContext: () => ({ profile: 'desktop' }),
      eventBus: {},
      getActiveItems: () => [item],
      setActivePlayingItem: () => {},
      getPlayer: () => ({ load: () => {} }),
      setStreamLoaded: () => {},
      ensurePlayerMounted: async () => ({
        loadMedia: async (opts) => {
          loadedOpts = { ...opts };
          return true;
        },
      }),
      renderState: () => {},
      jassubWorkerUrl: '/assets/jassub/worker.js',
      jassubWasmUrl: '/assets/jassub/jassub-worker.wasm',
      jassubLoader,
      resolvePlaybackInfo: async () => ({
        assSubtitleUrl: 'https://jf.local/Videos/ass-1/Subtitles/2/Stream.ass',
      }),
    });

    await controller(item);
    assert.equal(loadedOpts?.['jassubWorkerUrl'], '/assets/jassub/worker.js');
    assert.equal(loadedOpts?.['jassubWasmUrl'], '/assets/jassub/jassub-worker.wasm');
    assert.equal(loadedOpts?.['jassubLoader'], jassubLoader);
  });
});
