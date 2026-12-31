import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mountComponent } from '#test-harness';
import { SbcVideoPlayer } from '../../SbcVideoPlayer.ts';
import { syncDiscoveredMediaTracks } from '../mediaDriverAdapter.ts';

describe('ui-player L0 track delivery span & ASS teardown (#382)', () => {
  it('destroys _assBridge when subtitleTrack is set to off and clears via loadSubtitleTrack({})', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    let destroyed = 0;
    el._assBridge = { syncTime: () => {}, destroy: () => { destroyed += 1; }, loadAssTrack: () => {} } as never;
    el.playerState = { subtitleTrack: 'off' };
    assert.equal(destroyed, 1);
    assert.equal(el._assBridge, null);

    await el.loadSubtitleTrack({});
    assert.deepEqual(el._cues, []);
    assert.equal(el._assBridge, null);
    el.disconnectedCallback();
  });

  it('preserves authoritative multi-audio tracks when adaptive driver reports 0-1 tracks', () => {
    const host = {
      _state: { audioTracks: ['Japanese', 'English'], audioTrack: 'Japanese', subtitleTracks: ['off', 'English'], subtitleTrack: 'off' },
      _cues: [],
      _assBridge: null,
      _streamTextTracks: [],
      _els: null,
      _driver: null,
    } as never;

    syncDiscoveredMediaTracks(host, { getAudioLanguages: () => ['und'], getTextTracks: () => [] }, false);
    const state = Reflect.get(host, '_state') as { audioTracks: string[]; subtitleTracks: string[] };
    assert.deepEqual(state.audioTracks, ['Japanese', 'English']);
    assert.deepEqual(state.subtitleTracks, ['off', 'English']);
  });
});
