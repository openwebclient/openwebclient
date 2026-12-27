import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcLiveTvGuide } from '@openwebclient/ui-ecosystem/SbcLiveTvGuide';
import { mountComponent } from '#test-harness';

describe('SbcLiveTvGuide', () => {
  it('emits tune, record, and cancel-timer actions and imports HTTPS M3U channels', () => {
    const { el, root, dispatched } = mountComponent(SbcLiveTvGuide, {
      props: {
        channels: [{ id: 'ch-1', title: 'Channel 1' }],
        programs: [{ id: 'pr-1', channelId: 'ch-1', title: 'News' }],
        timers: [{ id: 'tm-1', name: 'News', status: 'Scheduled' }],
        supportsDvr: true,
      },
    });
    root.querySelector('button[data-action="tune"]')?.click();
    root.querySelector('button[data-action="record"]')?.click();
    root.querySelector('button[data-action="cancel-timer"]')?.click();

    assert.deepEqual(
      dispatched.map((e) => e.detail['action']),
      ['tune', 'record', 'cancel-timer'],
    );
    assert.equal(dispatched[2]?.detail['timerId'], 'tm-1');

    const count = el.importM3uText('#EXTM3U\n#EXTINF:-1,Sci-Fi Live\nhttps://stream.example.com/live.m3u8\n', 'custom.m3u');
    assert.equal(count, 1);
    assert.ok(root.innerHTML.includes('Sci-Fi Live'));
  });
});
