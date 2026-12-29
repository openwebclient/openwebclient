import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import { createDeviceContext } from '@openwebclient/platform';
import { createLazyPlaybackController } from '../lazyPlaybackBridge.ts';

describe('createLazyPlaybackController', () => {
  it('preserves pending deep-link item metadata before hydration and flushes it with onReady', async () => {
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
    let loadedId = '';
    let readyCount = 0;

    const controller = createLazyPlaybackController({
      getDeviceContext: () => deviceContext,
      eventBus,
      store,
      onReady: () => { readyCount += 1; },
      loadModules: async () => [
        {
          registerDefaultVideoDriver: () => {},
          createPlaybackEngine: () => ({
            getState: () => ({
              item: loadedId ? { id: loadedId, title: 'Tears of Steel' } : null,
              status: loadedId ? 'playing' : 'idle',
              positionSec: 0,
              durationSec: 120,
              bufferedSec: 0,
              playbackRate: 1,
              volume: 1,
              muted: false,
              streamUrl: 'https://example.invalid/tos.mpd',
              audioTrack: 'default',
              audioTracks: [],
              activeStreams: 1,
              subtitleTrack: 'off',
              subtitleTracks: ['off'],
              subtitleStyle: { fontSizePx: 18, color: '#fff', backgroundColor: 'rgba(0,0,0,0.7)', delaySec: 0 },
              qualityCeiling: 'auto',
              playMethod: 'DirectStream',
              activeSkipSegment: null,
              activeAdBreak: null,
              upNextItem: null,
              upNextCountdownSec: 0,
              skipModes: { intro: 'prompt', recap: 'prompt', outro: 'prompt' },
              contentRating: null,
              autoplayNext: true,
              isLive: false,
              subtitlesDelayedSec: 0,
              hardwareConfig: { maxBitrateKbps: 12000, bufferGoalSec: 20, gapJumpToleranceSec: 0.8, lowMemoryMode: false, preferredDrm: null },
              diagnostics: { engine: 'shaka', droppedFrames: 0, rebufferCount: 0, bitrateKbps: 0 },
            }),
            load: (item) => {
              loadedId = item.id;
              return controller.proxy.getState();
            },
            play: () => controller.proxy.getState(),
            pause: () => controller.proxy.getState(),
            seek: () => controller.proxy.getState(),
            skipActiveSegment: () => controller.proxy.getState(),
            stop: () => controller.proxy.getState(),
            startAdBreak: () => controller.proxy.getState(),
            endAdBreak: () => controller.proxy.getState(),
            setAudioTrack: () => controller.proxy.getState(),
            setSubtitleTrack: () => controller.proxy.getState(),
            setPlaybackRate: () => controller.proxy.getState(),
            setSubtitleStyle: () => controller.proxy.getState(),
            sendHeartbeat: () => controller.proxy.getState(),
            complete: () => controller.proxy.getState(),
          }),
        },
        { createVideoElementDriver: () => ({ id: 'html-video', mount: () => {}, destroy: () => {}, play: async () => {}, pause: () => {}, seek: () => {}, setVolume: () => {}, setMuted: () => {}, setPlaybackRate: () => {}, selectAudioTrack: () => {}, selectSubtitleTrack: () => {}, getSnapshot: () => ({ currentTimeSec: 0, durationSec: 0, bufferedSec: 0, paused: true, ended: false, readyState: 0 }) }) as never },
        { createShakaStreamEngine: () => ({ id: 'shaka', canPlay: () => true, load: async () => {}, destroy: async () => {} }) as never },
      ],
    });

    const preState = controller.proxy.load({ id: 'scifi-007', title: 'Tears of Steel' });
    assert.equal(preState.item?.id, 'scifi-007');
    assert.equal(controller.proxy.getState().item?.id, 'scifi-007');
    assert.equal(controller.proxy.getState().status, 'loading');

    await controller.ensurePlaybackEngine();
    assert.equal(loadedId, 'scifi-007');
    assert.equal(controller.proxy.getState().item?.id, 'scifi-007');
    assert.equal(readyCount, 1);
  });
});
