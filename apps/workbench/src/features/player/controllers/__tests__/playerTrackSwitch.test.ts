import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/app-kit/player';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import { TRACK_SWITCH_MODE } from '@openwebclient/data-types/backend';
import { PLAYER_EVENT } from '@openwebclient/data-types/player';
import { createPlaybackEngine } from '@openwebclient/media-core';
import { createDeviceContext } from '@openwebclient/platform';
import { createActionFeedback } from '../../../../shared/index.ts';
import { dispatchWorkbenchPlayerAction, type RenegotiateTrackOptions } from '../playerCommands.ts';
import { bindPlayerEvents } from '../playerEventBindings.ts';
import { renegotiatePlaybackTrack } from '../trackRenegotiation.ts';

describe('workbench L0 player track switching & renegotiation (#382)', () => {
  it('preserves active audioTrackId on server-renegotiate subtitle switch and hot-swaps sidecar without reload', async () => {
    const engine = createPlaybackEngine();
    engine.load({ id: 'ep-1', title: 'Ep 1', streamUrl: 'https://jf.invalid/ep1.m3u8', streamFormat: 'hls', durationSec: 1200 });
    engine.setAudioTrack('Japanese');

    const renegotiations: RenegotiateTrackOptions[] = [];
    const sidecars: Array<string | null> = [];
    const audioDescriptors = [
      { id: 'audio-1', language: 'jpn', label: 'Japanese', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
      { id: 'audio-2', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE },
    ];
    let subDescriptors = [
      { id: 'sub-3', language: 'eng', label: 'English (Signs)', switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false, url: 'https://jf.invalid/signs.ass' },
      { id: 'sub-4', language: 'eng', label: 'English (PGS)', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE, burnedIn: false },
    ];
    const opts = {
      getAudioTrackDescriptors: () => audioDescriptors,
      getSubtitleTrackDescriptors: () => subDescriptors,
      loadSidecarSubtitle: async (d: { id: string } | null) => { sidecars.push(d?.id ?? null); },
      renegotiateTrack: async (r: RenegotiateTrackOptions) => { renegotiations.push(r); },
    };

    await dispatchWorkbenchPlayerAction(engine, { command: PLAYER_COMMAND.SET_SUBTITLE, subtitleTrack: 'English (Signs)' }, () => true, async () => {}, opts);
    assert.deepEqual(sidecars, ['sub-3']);
    assert.equal(renegotiations.length, 0);

    subDescriptors = [
      { id: 'sub-3', language: 'eng', label: 'English (Signs)', switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false, url: 'https://jf.invalid/signs.ass' },
      { id: 'sub-4', language: 'eng', label: 'English (PGS)', switchMode: TRACK_SWITCH_MODE.SERVER_RENEGOTIATE, burnedIn: true },
    ];
    await dispatchWorkbenchPlayerAction(engine, { command: PLAYER_COMMAND.SET_SUBTITLE, subtitleTrack: 'English (PGS)' }, () => true, async () => {}, opts);
    assert.equal(renegotiations[0]?.audioTrackId, 'audio-1');
    assert.equal(renegotiations[0]?.subtitleTrackId, 'sub-4');

    await dispatchWorkbenchPlayerAction(engine, { command: PLAYER_COMMAND.SET_AUDIO, audioTrack: 'English' }, () => true, async () => {}, opts);
    assert.equal(renegotiations[1]?.audioTrackId, 'audio-2');
    assert.equal(renegotiations[1]?.subtitleTrackId, 'sub-4');
  });

  it('preserves pause state, skipSegments, and sets tracks after loadMedia on renegotiation', async () => {
    const engine = createPlaybackEngine();
    const item = { id: 'ep-1', title: 'Ep 1', kind: 'Episode', category: 'anime' as const, rating: 'TV-14', year: 2026, durationSec: 1200, durationLabel: '20m', streamUrl: 'https://jf.invalid/ep1.m3u8', streamFormat: 'hls' as const, synopsis: '' };
    engine.load(item);
    engine.pause();

    let loadMediaOpts: Record<string, unknown> | null = null;
    const playerEl = {
      _els: { video: { currentTime: 55 } },
      playerState: {},
      loadMedia: async (o: Record<string, unknown>) => { loadMediaOpts = o; return {}; },
    } as never;

    await renegotiatePlaybackTrack({
      getActivePlayingItem: () => item,
      getPlayer: () => engine,
      getPlayerEl: () => playerEl,
      resolvePlaybackStream: async () => ({
        streamUrl: 'https://jf.invalid/ep1-en.m3u8',
        format: 'hls',
        audioTracks: ['Japanese', 'English'],
        subtitleTracks: ['off'],
        skipSegments: [{ startSec: 10, endSec: 90, kind: 'intro' as const, label: 'Intro' }],
      }),
    }, { audioTrackId: 'audio-2', subtitleTrackId: null, audioTrack: 'English', subtitleTrack: 'off' });

    assert.equal(loadMediaOpts?.['autoplay'], false);
    assert.equal((loadMediaOpts?.['skipSegments'] as unknown[])?.length, 1);
    assert.equal(engine.getState().audioTrack, 'English');
    assert.equal(engine.getState().subtitleTrack, 'off');
  });

  it('preserves existing skipSegments when renegotiation response omits them', async () => {
    const engine = createPlaybackEngine();
    const item = {
      id: 'ep-1', title: 'Ep 1', kind: 'Episode', category: 'anime' as const, rating: 'TV-14', year: 2026,
      durationSec: 1200, durationLabel: '20m', streamUrl: 'https://jf.invalid/ep1.m3u8', streamFormat: 'hls' as const, synopsis: '',
      skipSegments: [{ startSec: 10, endSec: 90, kind: 'intro' as const, label: 'Intro' }],
    };
    engine.load(item);
    const loadMediaCalls: Array<{ readonly skipSegments?: ReadonlyArray<unknown> }> = [];
    const playerEl = {
      _els: { video: { currentTime: 30 } },
      playerState: {},
      loadMedia: async (o: { readonly skipSegments?: ReadonlyArray<unknown> }) => { loadMediaCalls.push(o); return {}; },
    } as never;

    await renegotiatePlaybackTrack({
      getActivePlayingItem: () => item,
      getPlayer: () => engine,
      getPlayerEl: () => playerEl,
      resolvePlaybackStream: async () => ({
        streamUrl: 'https://jf.invalid/ep1-en.m3u8',
        format: 'hls',
        audioTracks: ['Japanese', 'English'],
        subtitleTracks: ['off'],
      }),
    }, { audioTrackId: 'audio-2', audioTrack: 'English' });

    assert.equal(loadMediaCalls[0]?.skipSegments?.length, 1);
    assert.equal(engine.getState().positionSec, 30);
  });

  it('skips redundant shell renderState on transport actions and clears _cues/_assBridge on subtitle off without reloading', async () => {
    const listeners = new Map<string, Set<EventListener>>();
    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', {
      addEventListener: (type: string, fn: EventListener) => {
        const set = listeners.get(type) ?? new Set<EventListener>();
        set.add(fn);
        listeners.set(type, set);
      },
      removeEventListener: (type: string, fn: EventListener) => { listeners.get(type)?.delete(fn); },
    });

    try {
      const eventBus = createEventBus();
      const store = createReactiveStore({ eventBus });
      const engine = createPlaybackEngine({ deviceContext: createDeviceContext({ targetId: 'desktop-web' }), eventBus, store });
      const item = { id: 'ep-1', title: 'Ep 1', kind: 'Episode', category: 'anime' as const, rating: 'TV-14', year: 2026, durationSec: 1200, durationLabel: '20m', streamUrl: 'https://jf.invalid/ep1.m3u8', streamFormat: 'hls' as const, synopsis: '' };
      engine.load(item);

      let destroyed = 0;
      let loadMediaCount = 0;
      let renderCount = 0;
      const playerEl = {
        _cues: [{ id: 'c-1', startSec: 0, endSec: 1, text: 'hi' }],
        _assBridge: { destroy: () => { destroyed += 1; } },
        playerState: { subtitleTrack: 'English' },
        loadSubtitleTrack: async () => {},
        loadMedia: async () => { loadMediaCount += 1; },
      } as never;

      const dispose = bindPlayerEvents({
        store,
        feedback: createActionFeedback(),
        getPlayer: () => engine,
        getPlayerEl: () => playerEl,
        getActiveItems: () => [item],
        getActivePlayingItem: () => item,
        getStreamLoaded: () => true,
        playItem: async () => {},
        downloadItem: async () => {},
        renderState: () => { renderCount += 1; },
        eventBus,
      });

      eventBus.emit(PLAYER_EVENT.LOADED, {
        playbackInfo: {
          subtitleTrackDescriptors: [{ id: 'sub-1', language: 'eng', label: 'English', switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false }],
        },
      });

      for (const cmd of [PLAYER_COMMAND.TOGGLE_PLAY, PLAYER_COMMAND.SEEK_FORWARD, PLAYER_COMMAND.SEEK_BACK, PLAYER_COMMAND.SET_RATE]) {
        for (const fn of listeners.get('sbc-player-action') ?? []) {
          await fn(new CustomEvent('sbc-player-action', { detail: { command: cmd, ...(cmd === PLAYER_COMMAND.SET_RATE ? { rate: 1.5 } : {}) } }));
        }
      }
      assert.equal(renderCount, 0);

      for (const fn of listeners.get('sbc-player-action') ?? []) {
        await fn(new CustomEvent('sbc-player-action', { detail: { command: PLAYER_COMMAND.SET_SUBTITLE, subtitleTrack: 'off' } }));
      }
      assert.equal(destroyed, 1);
      assert.deepEqual((playerEl as { _cues: unknown[] })._cues, []);
      assert.equal((playerEl as { _assBridge: unknown })._assBridge, null);
      assert.equal(loadMediaCount, 0);
      dispose();
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
