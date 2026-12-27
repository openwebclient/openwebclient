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

    const dispatchedBeforeBusy = dispatched.length;
    el.busyChannelId = 'ch-1';
    const tuneBtn = root.querySelector('button[data-channel="ch-1"]');
    assert.equal(tuneBtn?.getAttribute('aria-busy'), 'true');
    assert.equal(tuneBtn?.getAttribute('aria-disabled'), 'true');
    assert.ok(root.innerHTML.includes('Tuning…'));
    tuneBtn?.click();
    assert.equal(dispatched.length, dispatchedBeforeBusy, 'busy tune button must guard duplicate activation');
    el.busyChannelId = null;
    assert.ok(root.innerHTML.includes('Tune Live'));
  });
});
