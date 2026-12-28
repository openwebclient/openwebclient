import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isLiveBroadcastExtension, LIVE_BROADCAST_CAPABILITY, type LiveBroadcastExtension } from '../liveBroadcast.ts';

describe('L1 LiveBroadcastExtension (#169)', () => {
  it('validates LiveBroadcastExtension implementations including EPG and DVR timers', async () => {
    const ext: LiveBroadcastExtension = {
      async listChannels() {
        return [{ id: 'ch-1', number: '101', name: 'News HD', streamUrl: 'https://example.invalid/live.m3u8', isHd: true }];
      },
      async getEpgPrograms() {
        return [{ id: 'prg-1', channelId: 'ch-1', title: 'Morning Brief', startAt: '2026-01-01T08:00:00Z', endAt: '2026-01-01T09:00:00Z' }];
      },
      async listDvrTimers() { return []; },
      async scheduleDvrTimer(input) {
        return { id: 'tm-1', channelId: input.channelId, title: input.title, status: 'scheduled', startAt: input.startAt, endAt: input.endAt };
      },
      async cancelDvrTimer(timerId) { return { cancelled: true, timerId }; },
    };

    assert.equal(LIVE_BROADCAST_CAPABILITY, 'liveBroadcast');
    assert.equal(isLiveBroadcastExtension(ext), true);
    const timer = await ext.scheduleDvrTimer({
      channelId: 'ch-1',
      title: 'Record Brief',
      startAt: '2026-01-01T08:00:00Z',
      endAt: '2026-01-01T09:00:00Z',
    });
    assert.equal(timer.status, 'scheduled');
    assert.equal((await ext.cancelDvrTimer('tm-1')).cancelled, true);
    assert.equal(isLiveBroadcastExtension({ listChannels: () => [] }), false);
  });
});
