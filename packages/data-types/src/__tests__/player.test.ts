import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isPlayerEvent,
  PLAYBACK_EVENT_PREFIX,
  PLAYER_EVENT,
  PLAYER_EVENT_PREFIX,
  PLAYER_EVENTS,
  type DrmConfigInput,
  type MediaSeekRange,
  type PlaybackHardwareConfig,
  type PlaybackState,
  type PlayerDriverFactory,
  type PlayerDriverLoadParams,
  type PlayerDriverPort,
  type PlayerEvent,
  type QosMetrics,
  type StreamAdapterLike,
  type SubtitleCue,
  type SubtitleStyleOptions,
  type TrickplayCue,
  type VideoElementLike,
} from '../player.ts';

describe('data-types/player', () => {
  it('models SubtitleCue, PlaybackState, StreamAdapterLike, and PlayerDriverPort/Factory', async () => {
    const cue: SubtitleCue = { id: 'c-1', startSec: 1.5, endSec: 4.0, text: 'Hello world' };
    const style: SubtitleStyleOptions = { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' };
    const trickplay: TrickplayCue = { startSec: 0, endSec: 10, spriteUrl: 'https://example.invalid/s.jpg' };
    const hardwareConfig: PlaybackHardwareConfig = {
      maxBitrateKbps: 15_000,
      bufferGoalSec: 30,
      gapJumpToleranceSec: 0.5,
      lowMemoryMode: false,
      preferredDrm: 'widevine',
    };

    const state: PlaybackState = {
      status: 'playing',
      item: { id: 'item-1', title: 'Sample' },
      positionSec: 12,
      durationSec: 120,
      playbackRate: 1,
      playMethod: 'DirectPlay',
      streamUrl: 'https://example.invalid/video.mp4',
      audioTrack: 'en',
      audioTracks: ['en'],
      subtitleTrack: 'en',
      subtitleTracks: ['en'],
      subtitleStyle: style,
      isLive: false,
      activeSkipSegment: null,
      activeAdBreak: null,
      upNextItem: null,
      upNextCountdownSec: 0,
      activeStreams: 1,
      hardwareConfig,
    };

    const seekRange: MediaSeekRange = { start: 0, end: 120 };
    const qos: QosMetrics = { startupTimeMs: 180, rebufferCount: 0, rebufferDurationMs: 0, gapJumpCount: 0, activeEngine: 'shaka' };
    const drm: DrmConfigInput = { widevineUrl: 'https://example.invalid/drm/widevine' };
    const adapter: StreamAdapterLike = {
      engine: 'shaka',
      isLive: () => false,
      getSeekRange: () => seekRange,
      getQualityLevels: () => [{ height: 1080, bandwidth: 6_000_000 }],
      setQualityCeiling: () => true,
    };
    const videoEl: VideoElementLike = { src: '', currentTime: 0, duration: 120, playbackRate: 1 };

    const factory: PlayerDriverFactory<{ readonly debug?: boolean }> = (): PlayerDriverPort => ({
      getQos: () => qos,
      getActiveAdapter: () => adapter,
      setRate: (rate) => rate,
      selectAudioTrack: () => undefined,
      selectTextTrack: () => undefined,
      requestPictureInPicture: async () => true,
      loadStream: async (params: PlayerDriverLoadParams) => ({
        activeEngine: 'shaka',
        streamUrl: params.streamUrl ?? '',
        adapter,
      }),
      destroy: () => undefined,
    });

    const driver = factory({ videoElement: videoEl, debug: false });
    const loaded = await driver.loadStream({ streamUrl: 'https://example.invalid/master.m3u8', format: 'hls', drm, autoplay: true });

    assert.equal(cue.text, 'Hello world');
    assert.equal(trickplay.startSec, 0);
    assert.equal(state.hardwareConfig.preferredDrm, 'widevine');
    assert.equal(loaded.activeEngine, 'shaka');
    assert.equal(driver.getActiveAdapter()?.getSeekRange?.()?.end, 120);
  });

  it('exports frozen PLAYER_EVENT constants, prefixes, and isPlayerEvent guard', () => {
    const sample: PlayerEvent = PLAYER_EVENT.LOADED;
    assert.equal(Object.isFrozen(PLAYER_EVENT), true);
    assert.equal(Object.isFrozen(PLAYER_EVENTS), true);
    assert.equal(PLAYER_EVENTS.length, 20);
    assert.equal(PLAYBACK_EVENT_PREFIX, 'playback:');
    assert.ok(PLAYER_EVENTS.every((ev) => ev.startsWith(PLAYER_EVENT_PREFIX)));
    assert.equal(isPlayerEvent(sample), true);
    assert.equal(isPlayerEvent('unknown:event'), false);
    assert.equal(isPlayerEvent(null), false);
  });
});
