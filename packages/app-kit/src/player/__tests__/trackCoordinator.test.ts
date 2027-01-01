import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TRACK_SWITCH_MODE } from '@openwebclient/data-types/backend';
import { createUniversalTrackCoordinator } from '../trackCoordinator.ts';
import { isTrackToggleMode, TRACK_TOGGLE_MODE } from '../trackToggleMode.ts';
import type { TrackCoordinatorEngineLike, TrackCoordinatorStateLike } from '../types/index.ts';

const makeEngine = (initial?: Partial<TrackCoordinatorStateLike>): {
  engine: TrackCoordinatorEngineLike;
  seeks: number[];
  loaded: Array<{ item: unknown; options: unknown }>;
} => {
  const state: { -readonly [K in keyof TrackCoordinatorStateLike]: TrackCoordinatorStateLike[K] } = {
    status: 'playing',
    positionSec: 0,
    playMethod: 'DirectStream',
    audioTrack: 'Japanese',
    audioTracks: ['Japanese', 'English'],
    subtitleTrack: 'off',
    subtitleTracks: ['off', 'English (Signs)'],
    upNextItem: null,
    item: { skipSegments: [{ startSec: 10, endSec: 85, label: 'Intro' }] },
    ...initial,
  };
  const seeks: number[] = [];
  const loaded: Array<{ item: unknown; options: unknown }> = [];
  const engine: TrackCoordinatorEngineLike = {
    getState: () => state,
    load: (item, options) => { loaded.push({ item, options }); },
    seek: (sec) => { seeks.push(sec); state.positionSec = sec; },
    setAudioTrack: (track) => { state.audioTrack = track; },
    setSubtitleTrack: (track) => { state.subtitleTrack = track; },
  };
  return { engine, seeks, loaded };
};

describe('app-kit/player/trackCoordinator', () => {
  it('freezes TRACK_TOGGLE_MODE and validates via isTrackToggleMode', () => {
    assert.equal(Object.isFrozen(TRACK_TOGGLE_MODE), true);
    assert.equal(isTrackToggleMode(TRACK_TOGGLE_MODE.OFF), true);
    assert.equal(isTrackToggleMode('en-US'), false);
  });

  it('preserves authoritative descriptors and prevents driver stub ["Default"] from stomping labels', () => {
    const { engine } = makeEngine();
    const coordinator = createUniversalTrackCoordinator({
      getPlayer: () => engine,
      initialAudioDescriptors: [
        { id: 'a1', language: 'jpn', label: 'Japanese', switchMode: TRACK_SWITCH_MODE.IN_BAND },
        { id: 'a2', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.IN_BAND },
      ],
      initialSubtitleDescriptors: [
        { id: 's1', language: 'eng', label: 'English (Signs)', switchMode: TRACK_SWITCH_MODE.SIDECAR },
      ],
    });

    assert.deepEqual(coordinator.resolveAudioTrackLabels(['Default']), ['Japanese', 'English']);
    assert.deepEqual(coordinator.resolveSubtitleTrackLabels(['Default']), ['off', 'English (Signs)']);
    assert.deepEqual(coordinator.resolveAudioTrackLabels(['Japanese', 'Commentary']), ['Japanese', 'Commentary']);
  });

  it('dispatches IN_BAND, SIDECAR, and SERVER_RENEGOTIATE modes cleanly', async () => {
    const { engine } = makeEngine();
    const sidecars: Array<string | null> = [];
    const renegotiations: Array<{ audioTrackId?: string; subtitleTrackId?: string | null }> = [];
    const coordinator = createUniversalTrackCoordinator({
      getPlayer: () => engine,
      initialAudioDescriptors: [
        { id: 'a1', language: 'jpn', label: 'Japanese', switchMode: TRACK_SWITCH_MODE.IN_BAND },
        { id: 'a2', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
      ],
      initialSubtitleDescriptors: [
        { id: 's1', language: 'eng', label: 'English (Signs)', switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false },
        { id: 's2', language: 'eng', label: 'English (PGS)', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE, burnedIn: false },
      ],
      loadSidecarSubtitle: async (d) => { sidecars.push(d?.id ?? null); },
      renegotiateTrack: async (opts) => { renegotiations.push(opts); },
    });

    await coordinator.switchAudioTrack('Japanese');
    assert.equal(renegotiations.length, 0);

    await coordinator.switchSubtitleTrack('English (Signs)');
    assert.deepEqual(sidecars, ['s1']);
    assert.equal(renegotiations.length, 0);

    coordinator.setDescriptors({
      subtitle: [
        { id: 's1', language: 'eng', label: 'English (Signs)', switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false },
        { id: 's2', language: 'eng', label: 'English (PGS)', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE, burnedIn: true },
      ],
    });
    await coordinator.switchSubtitleTrack('off');
    assert.deepEqual(sidecars, ['s1', null]);
    assert.equal(renegotiations.length, 1);

    await coordinator.switchAudioTrack('English');
    assert.equal(renegotiations[1]?.audioTrackId, 'a2');
  });

  it('preserves currentTime, pause state, and skipSegments across server renegotiation', async () => {
    const { engine, seeks, loaded } = makeEngine({ status: 'paused', positionSec: 42 });
    const item = { id: 'ep-1', title: 'Ep 1', streamUrl: 'https://cdn.invalid/ep1.m3u8', streamFormat: 'hls', durationSec: 1200 };
    const loadMediaCalls: Array<{ readonly autoplay?: boolean; readonly audioTracks?: ReadonlyArray<string>; readonly skipSegments?: ReadonlyArray<unknown> }> = [];

    const coordinator = createUniversalTrackCoordinator({
      getPlayer: () => engine,
      getActivePlayingItem: () => item,
      getPlayerEl: () => ({
        _els: { video: { currentTime: 77 } },
        playerState: {},
        loadMedia: async (opts) => { loadMediaCalls.push(opts); },
      }),
      initialAudioDescriptors: [
        { id: 'a1', language: 'jpn', label: 'Japanese', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
        { id: 'a2', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
      ],
      resolvePlaybackStream: async () => ({
        streamUrl: 'https://cdn.invalid/ep1-eng.m3u8',
        format: 'hls',
        audioTracks: ['Default'],
        subtitleTracks: ['Default'],
      }),
    });

    await coordinator.switchAudioTrack('English');
    assert.equal(loadMediaCalls[0]?.autoplay, false);
    assert.deepEqual(loadMediaCalls[0]?.audioTracks, ['Japanese', 'English']);
    assert.equal(loadMediaCalls[0]?.skipSegments?.length, 1);
    assert.equal(loaded.length, 1);
    assert.deepEqual(seeks, [77]);
  });
});
