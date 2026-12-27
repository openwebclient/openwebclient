import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcMusicHub } from '@openwebclient/ui-ecosystem/SbcMusicHub';
import { mountComponent } from '#test-harness';

describe('SbcMusicHub', () => {
  it('switches between tracks, lyrics, and chapters tabs and emits music actions', () => {
    const { root, dispatched } = mountComponent(SbcMusicHub, {
      props: {
        musicState: {
          albumTitle: 'Synth Horizons',
          artistName: 'Neon Pulse',
          currentTimeSec: 15,
          tracks: [{ id: 'tr-1', title: 'Intro', durationLabel: '3:10' }],
          lyrics: [{ timeSec: 10, text: 'Opening verse' }],
          chapters: [{ id: 'ch-1', title: 'Chapter 1', startSec: 120 }],
        },
      },
    });
    root.querySelector('button[data-play="tr-1"]')?.click();
    root.querySelector('button[data-action="instant-mix"]')?.click();
    root.querySelector('button[data-tab="lyrics"]')?.click();
    assert.ok(root.innerHTML.includes('Opening verse'));
    root.querySelector('button[data-tab="chapters"]')?.click();
    root.querySelector('button[data-chapter="120"]')?.click();

    assert.equal(dispatched[0]?.detail['action'], 'play-track');
    assert.equal(dispatched[1]?.detail['action'], 'instant-mix');
    assert.equal(dispatched[2]?.detail['action'], 'seek-chapter');
    assert.equal(dispatched[2]?.detail['startSec'], 120);
  });
});
