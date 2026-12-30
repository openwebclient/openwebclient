import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createLiveAdTransitionBuffer, reconcileActiveAdBreak } from '#src/adBreakReconciler';
import { createSsaiTimeline } from '#src/ssaiTimeline';

describe('reconcileActiveAdBreak & createLiveAdTransitionBuffer', () => {
  it('derives activeAdBreak from ssaiTimeline and SCTE-35 bounds without getting stuck after pod end', () => {
    const timeline = createSsaiTimeline([{ id: 'pod-mid', startSec: 100, endSec: 130 }]);
    const staleEventState = {
      active: true,
      podId: 'pod-mid',
      adIndex: 0,
      totalAds: 999,
      currentAd: { id: 'a1', durationSec: 30 },
      elapsedSec: 30,
      remainingSec: 0,
      canSkip: false,
      skipCountdownSec: null,
    };

    const inside = reconcileActiveAdBreak({
      streamTimeSec: 112,
      timeline,
      adBreakState: staleEventState,
    });
    assert.equal(inside.active, true);
    assert.equal(inside.source, 'ssai-timeline');
    assert.equal(inside.totalAds, 20);
    assert.equal(inside.remainingSec, 18);

    const exited = reconcileActiveAdBreak({
      streamTimeSec: 131,
      timeline,
      adBreakState: staleEventState,
    });
    assert.equal(exited.active, false);
    assert.equal(exited.source, 'none');

    const dateRangeActive = reconcileActiveAdBreak({
      streamTimeSec: 205,
      dateRanges: [{ id: 'scte-1', startSec: 200, endSec: 220, scte35Cmd: '0xFC' }],
    });
    assert.equal(dateRangeActive.active, true);
    assert.equal(dateRangeActive.source, 'daterange-scte35');
    assert.equal(dateRangeActive.remainingSec, 15);
  });

  it('buffers stream:ended and channel:raid during AD_BREAK and re-resolves channel liveness on exit', async () => {
    const bus = createEventBus();
    const resolvedEvents: unknown[] = [];
    bus.on('ads:transition-resolved', (d) => resolvedEvents.push(d));

    const buf = createLiveAdTransitionBuffer({ eventBus: bus });
    const immediate = buf.enqueue({ type: 'stream:ended', channelId: 'ch-1' });
    assert.equal(immediate.buffered, false);

    buf.setAdBreakActive(true);
    assert.equal(buf.isInAdBreak(), true);
    assert.equal(buf.enqueue({ type: 'stream:ended', channelId: 'ch-1' }).buffered, true);
    assert.equal(buf.enqueue({ type: 'channel:raid', channelId: 'ch-1', targetChannelId: 'ch-2' }).buffered, true);
    assert.equal(buf.getQueued().length, 2);

    const res = await buf.drainAndResolve(async (id) => ({
      live: true,
      channelId: id,
      streamUrl: `https://cdn.example/live/${id}.m3u8`,
    }));
    assert.equal(buf.isInAdBreak(), false);
    assert.equal(buf.getQueued().length, 0);
    assert.equal(res?.channelId, 'ch-2');
    assert.equal(res?.live, true);
    assert.equal(resolvedEvents.length, 1);
  });
});
