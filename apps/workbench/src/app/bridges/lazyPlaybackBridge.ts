import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { MediaItem } from '@openwebclient/data-types';
import type { PlaybackEngine, PlaybackState } from '@openwebclient/media-core';
import type { DeviceContext } from '@openwebclient/platform';

const IDLE_PLAYBACK_STATE: PlaybackState = Object.freeze({
  item: null,
  status: 'idle',
  positionSec: 0,
  durationSec: 0,
  bufferedSec: 0,
  playbackRate: 1,
  volume: 1,
  muted: false,
  streamUrl: null,
  audioTrack: 'default',
  audioTracks: [],
  activeStreams: 0,
  subtitleTrack: 'off',
  subtitleTracks: ['off'],
  subtitleStyle: { fontSizePx: 18, color: '#ffffff', backgroundColor: 'rgba(0,0,0,0.7)', delaySec: 0 },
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
  diagnostics: { engine: 'idle', droppedFrames: 0, rebufferCount: 0, bitrateKbps: 0 },
});

/** Runtime dependencies required to lazily initialize the playback engine. */
export interface LazyPlaybackDeps {
  readonly getDeviceContext: () => DeviceContext;
  readonly eventBus: EventBus;
  readonly store: ReactiveStore<ClientState>;
  readonly onReady?: () => void;
  readonly loadModules?: () => Promise<readonly [
    Pick<typeof import('@openwebclient/media-core'), 'createPlaybackEngine' | 'registerDefaultVideoDriver'>,
    Pick<typeof import('@openwebclient/playback-driver-html'), 'createVideoElementDriver'>,
    Pick<typeof import('@openwebclient/playback-driver-shaka'), 'createShakaStreamEngine'>,
  ]>;
}

const defaultLoadModules = () =>
  Promise.all([
    import('@openwebclient/media-core'),
    import('@openwebclient/playback-driver-html'),
    import('@openwebclient/playback-driver-shaka'),
  ]);

/** Creates a lazy `PlaybackEngine` proxy that defers `media-core` and Shaka/HTML drivers until playback is needed. */
export const createLazyPlaybackController = (deps: LazyPlaybackDeps) => {
  let realPlayer: PlaybackEngine | null = null;
  let loadPromise: Promise<PlaybackEngine> | null = null;
  let pendingLoad: { item: Partial<MediaItem> & { id: string }; options?: Parameters<PlaybackEngine['load']>[1] } | null = null;

  const ensurePlaybackEngine = async (): Promise<PlaybackEngine> => {
    if (realPlayer) return realPlayer;

    if (!loadPromise) {
      loadPromise = (async () => {
        const [{ createPlaybackEngine, registerDefaultVideoDriver }, { createVideoElementDriver }, { createShakaStreamEngine }] = await (deps.loadModules ?? defaultLoadModules)();

        const shakaEngine = createShakaStreamEngine();
        registerDefaultVideoDriver((opts) => createVideoElementDriver({ ...opts, engines: [shakaEngine] }));
        realPlayer = createPlaybackEngine({ deviceContext: deps.getDeviceContext(), eventBus: deps.eventBus, store: deps.store });

        if (pendingLoad) {
          realPlayer.load(pendingLoad.item, pendingLoad.options);
          pendingLoad = null;
        }

        deps.onReady?.();
        return realPlayer;
      })();
    }

    return loadPromise;
  };

  const resetForTarget = async (): Promise<void> => {
    if (!realPlayer) return;
    const { createPlaybackEngine } = await import('@openwebclient/media-core');
    realPlayer = createPlaybackEngine({ deviceContext: deps.getDeviceContext(), eventBus: deps.eventBus, store: deps.store });
  };

  const getPendingState = (): PlaybackState => (
    pendingLoad
      ? { ...IDLE_PLAYBACK_STATE, item: { id: pendingLoad.item.id, title: pendingLoad.item.title ?? '' }, status: 'loading', upNextItem: pendingLoad.options?.upNextItem ?? null }
      : IDLE_PLAYBACK_STATE
  );

  const proxy: PlaybackEngine = {
    getState: () => (realPlayer ? realPlayer.getState() : getPendingState()),
    load: (item, options) => {
      if (realPlayer) return realPlayer.load(item, options);
      pendingLoad = { item, options };
      return { ...IDLE_PLAYBACK_STATE, item: { id: item.id, title: item.title ?? '' }, upNextItem: options?.upNextItem ?? null };
    },
    play: () => (realPlayer ? realPlayer.play() : IDLE_PLAYBACK_STATE),
    pause: () => (realPlayer ? realPlayer.pause() : IDLE_PLAYBACK_STATE),
    seek: (t) => (realPlayer ? realPlayer.seek(t) : IDLE_PLAYBACK_STATE),
    skipActiveSegment: () => (realPlayer ? realPlayer.skipActiveSegment() : IDLE_PLAYBACK_STATE),
    stop: () => (realPlayer ? realPlayer.stop() : IDLE_PLAYBACK_STATE),
    startAdBreak: (b) => (realPlayer ? realPlayer.startAdBreak(b) : IDLE_PLAYBACK_STATE),
    endAdBreak: () => (realPlayer ? realPlayer.endAdBreak() : IDLE_PLAYBACK_STATE),
    setAudioTrack: (t) => (realPlayer ? realPlayer.setAudioTrack(t) : IDLE_PLAYBACK_STATE),
    setSubtitleTrack: (t) => (realPlayer ? realPlayer.setSubtitleTrack(t) : IDLE_PLAYBACK_STATE),
    setPlaybackRate: (r) => (realPlayer ? realPlayer.setPlaybackRate(r) : IDLE_PLAYBACK_STATE),
    setSubtitleStyle: (s) => (realPlayer ? realPlayer.setSubtitleStyle(s) : IDLE_PLAYBACK_STATE),
    sendHeartbeat: () => (realPlayer ? realPlayer.sendHeartbeat() : IDLE_PLAYBACK_STATE),
    complete: () => (realPlayer ? realPlayer.complete() : IDLE_PLAYBACK_STATE),
  };

  return { proxy, ensurePlaybackEngine, resetForTarget };
};
