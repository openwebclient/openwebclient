import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createAdBreakManager } from '#src/adBreakManager';

describe('createAdBreakManager', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sut: ReturnType<typeof createAdBreakManager>;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createAdBreakManager({ eventBus });
  });

  it('tracks VAST quartile beacons, enforces skippableAfterSec, and completes ad pods', () => {
    const fired: string[] = [];
    eventBus.on('ads:impression', () => fired.push('impression'));
    eventBus.on('ads:firstQuartile', () => fired.push('q1'));
    eventBus.on('ads:midpoint', () => fired.push('mid'));
    eventBus.on('ads:thirdQuartile', () => fired.push('q3'));
    eventBus.on('ads:complete', () => fired.push('complete'));
    eventBus.on('ads:pod-complete', () => fired.push('pod-complete'));

    sut.startPod({
      id: 'pod-1',
      ads: [{ id: 'ad-1', durationSec: 20, skippableAfterSec: 5 }],
    });
    assert.equal(sut.getState().canSkip, false);

    sut.advance(5);
    assert.equal(sut.getState().canSkip, true);
    sut.advance(5);
    sut.advance(5);
    sut.advance(5);

    assert.deepEqual(fired, ['impression', 'q1', 'mid', 'q3', 'complete', 'pod-complete']);
  });

  it('caps sentinel pod counts at 20, rejects non-finite durations, and bounds beacons[] ring buffer', () => {
    const capped = createAdBreakManager({ maxBeacons: 5 });
    const manyAds = Array.from({ length: 25 }, (_, i) => ({ id: `ad-${i}`, durationSec: 10 }));
    manyAds.push({ id: 'bad-nan', durationSec: Number.NaN });
    manyAds.push({ id: 'bad-inf', durationSec: Number.POSITIVE_INFINITY });

    const st = capped.startPod({ id: 'sentinel-pod', ads: manyAds });
    assert.equal(st.totalAds, 20);
    for (let i = 0; i < 6; i += 1) capped.advance(10);
    assert.ok(capped.getBeacons().length <= 5);

    assert.throws(
      () => capped.startPod({ id: 'invalid-pod', ads: [{ id: 'bad', durationSec: Number.NaN }] }),
      /at least one ad/i,
    );
  });

  it('deduplicates quartile beacons across incremental advances and enforces skipAd thresholds', () => {
    const events: string[] = [];
    const mgr = createAdBreakManager({
      beaconSink: (entry) => events.push(`${entry.adId}:${entry.eventType}`),
    });

    mgr.startPod({
      id: 'pod-dedup',
      ads: [
        { id: 'ad-1', durationSec: 20, skippableAfterSec: 10 },
        { id: 'ad-2', durationSec: 10, skippableAfterSec: null },
      ],
    });

    assert.equal(mgr.skipAd().skipped, false);
    mgr.advance(0);
    mgr.advance(-5);
    for (let i = 0; i < 5; i += 1) mgr.advance(2); // elapsed = 10s (50%)

    assert.deepEqual(events, [
      'ad-1:impression',
      'ad-1:start',
      'ad-1:firstQuartile',
      'ad-1:midpoint',
    ]);

    const skipped = mgr.skipAd();
    assert.equal(skipped.skipped, true);
    assert.equal(mgr.getState().currentAd?.id, 'ad-2');
    assert.deepEqual(events.slice(4), ['ad-1:skip', 'ad-2:impression', 'ad-2:start']);
  });
});
