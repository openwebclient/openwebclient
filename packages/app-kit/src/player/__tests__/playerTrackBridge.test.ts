import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TRACK_SWITCH_MODE } from '@openwebclient/data-types/backend';
import { createPlayerTrackBridge, isPlayerTrackKind, PLAYER_TRACK_KIND } from '../playerTrackBridge.ts';
import type {
  PlayerSidecarSubtitleRoute,
  PlayerTrackRenegotiationOptions,
  TrackCoordinatorEngineLike,
  TrackCoordinatorStateLike,
} from '../types/index.ts';

const makeEngine = (initial?: Partial<TrackCoordinatorStateLike>): {
  engine: TrackCoordinatorEngineLike;
  state: { -readonly [K in keyof TrackCoordinatorStateLike]: TrackCoordinatorStateLike[K] };
  seeks: number[];
} => {
  const state: { -readonly [K in keyof TrackCoordinatorStateLike]: TrackCoordinatorStateLike[K] } = {
    status: 'playing',
    positionSec: 12,
    playMethod: 'DirectStream',
    audioTrack: 'Japanese',
    audioTracks: ['Japanese', 'English'],
    subtitleTrack: 'off',
    subtitleTracks: ['off', 'English (VTT)', 'English (ASS)', 'English (PGS)'],
    upNextItem: null,
    item: null,
    ...initial,
  };
  const seeks: number[] = [];
  const engine: TrackCoordinatorEngineLike = {
    getState: () => state,
    load: () => {},
    seek: (sec) => { seeks.push(sec); state.positionSec = sec; },
    setAudioTrack: (track) => { state.audioTrack = track; },
    setSubtitleTrack: (track) => { state.subtitleTrack = track; },
  };
  return { engine, state, seeks };
};

describe('app-kit/player/playerTrackBridge', () => {
  it('validates PLAYER_TRACK_KIND via isPlayerTrackKind', () => {
    assert.equal(isPlayerTrackKind(PLAYER_TRACK_KIND.SUBTITLE), true);
    assert.equal(isPlayerTrackKind(PLAYER_TRACK_KIND.AUDIO), true);
    assert.equal(isPlayerTrackKind('video'), false);
    assert.equal(isPlayerTrackKind(null), false);
  });

  it('normalizes mixed descriptors and string tracks and routes sidecar VTT, ASS/SSA, and off clearing', async () => {
    const { engine, state } = makeEngine();
    const item = { id: 'ep-1', streamUrl: 'https://cdn.invalid/ep1.m3u8', streamFormat: 'hls' };
    const routes: PlayerSidecarSubtitleRoute[] = [];

    const bridge = createPlayerTrackBridge({
      getPlayer: () => engine,
      getActivePlayingItem: () => item,
      getPlayerEl: () => ({
        _els: { video: { currentTime: 25 } },
        playerState: {},
        loadMedia: async () => {},
        loadSidecarSubtitle: (route) => { routes.push(route); },
      }),
      initialSubtitleDescriptors: [
        {
          id: '2',
          language: 'eng',
          label: 'English (VTT)',
          format: 'vtt',
          url: 'https://jf.local/Subtitles/2/0/Stream.vtt',
          fallbackUrls: [
            'https://jf.local/Subtitles/2/0/Stream.vtt',
            'https://jf.local/Subtitles/2/Stream.srt',
          ],
        },
        {
          id: '3',
          language: 'eng',
          label: 'English (ASS)',
          format: 'ass',
          url: 'https://jf.local/Subtitles/3/Stream.ass',
          fallbackUrls: ['https://jf.local/Subtitles/3/Stream.ass'],
        },
      ],
      subtitleTracks: ['off', 'English (VTT)', 'In-Band CC'],
    });

    assert.deepEqual(
      bridge.getSubtitleTrackDescriptors().map((d) => d.label),
      ['English (VTT)', 'English (ASS)', 'In-Band CC'],
    );

    await bridge.switchTrack(PLAYER_TRACK_KIND.SUBTITLE, '2');
    assert.equal(state.subtitleTrack, 'English (VTT)');
    assert.equal(routes[0]?.subtitlesUrl, 'https://jf.local/Subtitles/2/0/Stream.vtt');
    assert.equal(routes[0]?.assSubtitleUrl, null);
    assert.deepEqual(routes[0]?.subtitleFallbackUrls, [
      'https://jf.local/Subtitles/2/0/Stream.vtt',
      'https://jf.local/Subtitles/2/Stream.srt',
    ]);

    await bridge.switchTrack(PLAYER_TRACK_KIND.SUBTITLE, 'English (ASS)');
    assert.equal(state.subtitleTrack, 'English (ASS)');
    assert.equal(routes[1]?.assSubtitleUrl, 'https://jf.local/Subtitles/3/Stream.ass');
    assert.equal(routes[1]?.subtitlesUrl, null);

    await bridge.switchTrack(PLAYER_TRACK_KIND.SUBTITLE, 'off');
    assert.equal(state.subtitleTrack, 'off');
    assert.equal(routes[2]?.assSubtitleUrl, null);
    assert.equal(routes[2]?.subtitlesUrl, null);
    assert.deepEqual(routes[2]?.subtitleFallbackUrls, []);
  });

  it('renegotiates burn-in subtitles and audio tracks (by numeric index or label) with stream indices and lowMemoryMode', async () => {
    const { engine, seeks } = makeEngine({ positionSec: 45 });
    const item = { id: 'ep-2', streamUrl: 'https://cdn.invalid/ep2.m3u8', streamFormat: 'hls' };
    const resolveCalls: Array<PlayerTrackRenegotiationOptions | undefined> = [];

    const bridge = createPlayerTrackBridge({
      getPlayer: () => engine,
      getActivePlayingItem: () => item,
      getPlayerEl: () => ({
        _els: { video: { currentTime: 90 } },
        playerState: {},
        loadMedia: async () => {},
      }),
      lowMemoryMode: true,
      initialAudioDescriptors: [
        { id: '0', language: 'jpn', label: 'Japanese', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
        { id: '1', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
      ],
      initialSubtitleDescriptors: [
        { id: '4', language: 'eng', label: 'English (PGS)', codec: 'pgssub' },
      ],
      resolvePlaybackStream: async (_item, opts) => {
        resolveCalls.push(opts);
        return {
          streamUrl: 'https://cdn.invalid/ep2-renegotiated.m3u8',
          format: 'hls',
          audioTracks: ['Japanese', 'English'],
          subtitleTracks: ['off', 'English (PGS)'],
        };
      },
    });

    await bridge.switchTrack(PLAYER_TRACK_KIND.SUBTITLE, '4');
    assert.equal(resolveCalls[0]?.subtitleStreamIndex, 4);
    assert.equal(resolveCalls[0]?.audioStreamIndex, 0);
    assert.equal(resolveCalls[0]?.startTimeSec, 90);
    assert.equal(resolveCalls[0]?.lowMemoryMode, true);

    await bridge.switchTrack(PLAYER_TRACK_KIND.AUDIO, 1);
    assert.equal(resolveCalls[1]?.audioStreamIndex, 1);
    assert.equal(resolveCalls[1]?.subtitleStreamIndex, 4);

    await bridge.switchTrack(PLAYER_TRACK_KIND.AUDIO, 'Japanese');
    assert.equal(resolveCalls[2]?.audioStreamIndex, 0);

    await bridge.switchTrack(PLAYER_TRACK_KIND.SUBTITLE, 'off');
    assert.equal(resolveCalls[3]?.subtitleStreamIndex, -1);
    assert.deepEqual(seeks, [90, 90, 90, 90]);
  });

  it('strips audio- and sub- prefixes when parsing stream indices during renegotiation', async () => {
    const { engine } = makeEngine({ positionSec: 30 });
    const item = { id: 'ep-prefixed', streamUrl: 'https://cdn.invalid/ep.m3u8', streamFormat: 'hls' };
    const resolveCalls: Array<PlayerTrackRenegotiationOptions | undefined> = [];

    const bridge = createPlayerTrackBridge({
      getPlayer: () => engine,
      getActivePlayingItem: () => item,
      getPlayerEl: () => ({ _els: { video: { currentTime: 30 } }, playerState: {}, loadMedia: async () => {} }),
      initialAudioDescriptors: [
        { id: 'audio-1', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
      ],
      initialSubtitleDescriptors: [
        { id: 'sub-2', language: 'eng', label: 'English (PGS)', codec: 'pgssub' },
      ],
      resolvePlaybackStream: async (_item, opts) => {
        resolveCalls.push(opts);
        return { streamUrl: 'https://cdn.invalid/ep-next.m3u8', format: 'hls' };
      },
    });

    await bridge.switchTrack(PLAYER_TRACK_KIND.AUDIO, 'audio-1');
    assert.equal(resolveCalls[0]?.audioStreamIndex, 1);

    await bridge.switchTrack(PLAYER_TRACK_KIND.SUBTITLE, 'sub-2');
    assert.equal(resolveCalls[1]?.audioStreamIndex, 1);
    assert.equal(resolveCalls[1]?.subtitleStreamIndex, 2);
  });

  it('no-ops safely when active item or player element is missing', async () => {
    const { engine, state } = makeEngine();
    let resolveCount = 0;

    const noItemBridge = createPlayerTrackBridge({
      getPlayer: () => engine,
      getActivePlayingItem: () => null,
      getPlayerEl: () => ({ playerState: {}, loadMedia: async () => {} }),
      initialAudioDescriptors: [
        { id: '1', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
      ],
      resolvePlaybackStream: async () => { resolveCount += 1; return null; },
    });

    await noItemBridge.switchTrack(PLAYER_TRACK_KIND.AUDIO, '1');
    assert.equal(state.audioTrack, 'Japanese');
    assert.equal(resolveCount, 0);

    const noElBridge = createPlayerTrackBridge({
      getPlayer: () => engine,
      getActivePlayingItem: () => ({ id: 'ep-3', streamUrl: 'https://cdn.invalid/ep3.m3u8', streamFormat: 'hls' }),
      getPlayerEl: () => null,
      initialSubtitleDescriptors: [
        { id: '2', language: 'eng', label: 'English (VTT)', format: 'vtt', url: 'https://jf.local/2.vtt' },
      ],
    });

    await noElBridge.switchTrack(PLAYER_TRACK_KIND.SUBTITLE, '2');
    assert.equal(state.subtitleTrack, 'off');
  });
});
