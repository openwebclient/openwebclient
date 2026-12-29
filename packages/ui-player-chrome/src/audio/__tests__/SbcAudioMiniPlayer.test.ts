import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAudioMiniPlayer } from '@openwebclient/ui-player-chrome/audio-mini-player';
import { mountComponent } from '#test-harness';

describe('SbcAudioMiniPlayer', () => {
  it('emits transport commands when a track is queued', () => {
    const { root, dispatched } = mountComponent(SbcAudioMiniPlayer, {
      props: {
        queueState: {
          currentTrack: { id: 't-1', title: 'Ambient Waves' },
          playing: true,
          shuffle: false,
          repeat: 'off',
        },
      },
    });
    const btn = root.querySelector('button[data-cmd]');
    assert.ok(btn);
    btn.click();
    assert.equal(dispatched[0]?.type, 'sbc-audio-action');
  });
});
