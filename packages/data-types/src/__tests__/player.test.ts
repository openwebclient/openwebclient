import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DOWNLOAD_ITEM_SOURCE,
  DOWNLOAD_ITEM_SOURCES,
  isDownloadItemSource,
  isMediaErrorCode,
  isPlaybackStatus,
  isPlayerEvent,
  isPlayItemSource,
  isPlayMethod,
  MEDIA_ERROR_CODE,
  MEDIA_ERROR_CODES,
  MEDIA_ERROR_NAME,
  PLAY_ITEM_SOURCE,
  PLAY_ITEM_SOURCES,
  PLAY_METHOD,
  PLAY_METHODS,
  PLAYBACK_EVENT_PREFIX,
  PLAYBACK_STATUS,
  PLAYBACK_STATUSES,
  PLAYER_EVENT,
  PLAYER_EVENT_PREFIX,
  PLAYER_EVENTS,
  VIDEO_ERROR_EVENT,
  VIDEO_EVENT,
  type DrmConfigInput,
  type MediaErrorCode,
  type MediaSeekRange,
  type PlaybackHardwareConfig,
  type PlaybackState,
  type PlaybackStatus,
  type PlayerDriverFactory,
  type PlayerDriverLoadParams,
  type PlayerDriverPort,
  type PlayerEvent,
  type PlayMethod,
  type QosMetrics,
  type StreamAdapterLike,
  type SubtitleCue,
  type SubtitleStyleOptions,
  type TrickplayCue,
  type VideoElementLike,
} from '../player/index.ts';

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

    const status: PlaybackStatus = PLAYBACK_STATUS.PLAYING;
    const playMethod: PlayMethod = PLAY_METHOD.DIRECT_PLAY;
    const state: PlaybackState = {
      status,
      item: { id: 'item-1', title: 'Sample' },
      positionSec: 12,
      durationSec: 120,
      playbackRate: 1,
      playMethod,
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
    assert.equal(Object.isFrozen(VIDEO_EVENT), true);
    assert.equal(PLAYER_EVENTS.length, 23);
    assert.equal(PLAYBACK_EVENT_PREFIX, 'playback:');
    assert.equal(VIDEO_ERROR_EVENT, 'video:error');
    assert.ok(PLAYER_EVENTS.every((ev) => ev.startsWith(PLAYER_EVENT_PREFIX)));
    assert.equal(isPlayerEvent(sample), true);
    assert.equal(isPlayerEvent('unknown:event'), false);
    assert.equal(isPlayerEvent(null), false);
  });

  it('exports frozen PLAYBACK_STATUS, PLAY_METHOD, MEDIA_ERROR_CODE, MEDIA_ERROR_NAME and runtime guards', () => {
    const errCode: MediaErrorCode = MEDIA_ERROR_CODE.DECODE;
    assert.equal(Object.isFrozen(PLAYBACK_STATUS), true);
    assert.equal(Object.isFrozen(PLAYBACK_STATUSES), true);
    assert.equal(Object.isFrozen(PLAY_METHOD), true);
    assert.equal(Object.isFrozen(PLAY_METHODS), true);
    assert.equal(Object.isFrozen(MEDIA_ERROR_CODE), true);
    assert.equal(Object.isFrozen(MEDIA_ERROR_CODES), true);
    assert.equal(Object.isFrozen(MEDIA_ERROR_NAME), true);
    assert.equal(errCode, 3);
    assert.equal(MEDIA_ERROR_NAME.DECODE, 'MEDIA_ERR_DECODE');

    assert.equal(isPlaybackStatus(PLAYBACK_STATUS.PLAYING), true);
    assert.equal(isPlaybackStatus(PLAYBACK_STATUS.AD_BREAK), true);
    assert.equal(isPlaybackStatus('unknown'), false);
    assert.equal(isPlaybackStatus(123), false);

    assert.equal(isPlayMethod(PLAY_METHOD.DIRECT_PLAY), true);
    assert.equal(isPlayMethod(PLAY_METHOD.TRANSCODE), true);
    assert.equal(isPlayMethod('LocalFile'), false);
    assert.equal(isPlayMethod(null), false);

    assert.equal(isMediaErrorCode(MEDIA_ERROR_CODE.ABORTED), true);
    assert.equal(isMediaErrorCode(MEDIA_ERROR_CODE.DECODE), true);
    assert.equal(isMediaErrorCode(99), false);
    assert.equal(isMediaErrorCode('3'), false);

    assert.equal(Object.isFrozen(PLAY_ITEM_SOURCE), true);
    assert.equal(Object.isFrozen(PLAY_ITEM_SOURCES), true);
    assert.equal(isPlayItemSource(PLAY_ITEM_SOURCE.HERO), true);
    assert.equal(isPlayItemSource(PLAY_ITEM_SOURCE.DETAILS_EPISODE), true);
    assert.equal(isPlayItemSource('unknown'), false);
    assert.equal(isPlayItemSource(null), false);

    assert.equal(Object.isFrozen(DOWNLOAD_ITEM_SOURCE), true);
    assert.equal(Object.isFrozen(DOWNLOAD_ITEM_SOURCES), true);
    assert.equal(isDownloadItemSource(DOWNLOAD_ITEM_SOURCE.DETAILS), true);
    assert.equal(isDownloadItemSource(DOWNLOAD_ITEM_SOURCE.PLAYER), true);
    assert.equal(isDownloadItemSource('hero'), false);
    assert.equal(isDownloadItemSource(undefined), false);
  });
});
