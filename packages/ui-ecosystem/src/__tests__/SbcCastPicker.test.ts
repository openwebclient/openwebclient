import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCastPicker } from '@openwebclient/ui-ecosystem/SbcCastPicker';
import { mountComponent } from '#test-harness';

describe('SbcCastPicker', () => {
  it('emits target selection and remote transport commands', () => {
    const { root, dispatched } = mountComponent(SbcCastPicker, {
      props: {
        castState: {
          supported: true,
          selectedSessionId: 'tv-1',
          sessions: [{ id: 'tv-1', deviceName: 'Living Room TV', nowPlaying: 'Doc' }],
        },
      },
    });
    root.querySelector('button[data-session="tv-1"]')?.click();
    root.querySelector('button[data-cmd="Pause"]')?.click();

    assert.equal(dispatched[0]?.detail['action'], 'select');
    assert.equal(dispatched[1]?.detail['action'], 'command');
    assert.equal(dispatched[1]?.detail['command'], 'Pause');
  });
});
