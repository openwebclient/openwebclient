import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPlaybackEngine } from '@openwebclient/media-core';
import { dispatchWorkbenchPlayerAction, type RenegotiateTrackOptions } from '../playerCommands.ts';
import { renegotiatePlaybackTrack } from '../trackRenegotiation.ts';

describe('workbench L0 player track switching & renegotiation (#382)', () => {
  it('preserves active audioTrackId on server-renegotiate subtitle switch and hot-swaps sidecar without reload', async () => {
    const engine = createPlaybackEngine();
    engine.load({ id: 'ep-1', title: 'Ep 1', streamUrl: 'https://jf.invalid/ep1.m3u8', streamFormat: 'hls', durationSec: 1200 });
    engine.setAudioTrack('Japanese');

    const renegotiations: RenegotiateTrackOptions[] = [];
    const sidecars: Array<string | null> = [];
    const audioDescriptors = [
      { id: 'audio-1', language: 'jpn', label: 'Japanese', switchMode: 'server-renegotiate' as const },
      { id: 'audio-2', language: 'eng', label: 'English', switchMode: 'server-renegotiate' as const },
    ];
    let subDescriptors = [
      { id: 'sub-3', language: 'eng', label: 'English (Signs)', switchMode: 'sidecar' as const, burnedIn: false, url: 'https://jf.invalid/signs.ass' },
      { id: 'sub-4', language: 'eng', label: 'English (PGS)', switchMode: 'server-renegotiate' as const, burnedIn: false },
    ];
    const opts = {
      getAudioTrackDescriptors: () => audioDescriptors,
      getSubtitleTrackDescriptors: () => subDescriptors,
      loadSidecarSubtitle: async (d: { id: string } | null) => { sidecars.push(d?.id ?? null); },
      renegotiateTrack: async (r: RenegotiateTrackOptions) => { renegotiations.push(r); },
    };

    await dispatchWorkbenchPlayerAction(engine, { command: 'set-subtitle', subtitleTrack: 'English (Signs)' }, () => true, async () => {}, opts);
    assert.deepEqual(sidecars, ['sub-3']);
    assert.equal(renegotiations.length, 0);

    subDescriptors = [
      { id: 'sub-3', language: 'eng', label: 'English (Signs)', switchMode: 'sidecar' as const, burnedIn: false, url: 'https://jf.invalid/signs.ass' },
      { id: 'sub-4', language: 'eng', label: 'English (PGS)', switchMode: 'server-renegotiate' as const, burnedIn: true },
    ];
    await dispatchWorkbenchPlayerAction(engine, { command: 'set-subtitle', subtitleTrack: 'English (PGS)' }, () => true, async () => {}, opts);
    assert.equal(renegotiations[0]?.audioTrackId, 'audio-1');
    assert.equal(renegotiations[0]?.subtitleTrackId, 'sub-4');

    await dispatchWorkbenchPlayerAction(engine, { command: 'set-audio', audioTrack: 'English' }, () => true, async () => {}, opts);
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
});
