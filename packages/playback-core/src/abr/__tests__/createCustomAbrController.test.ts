import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createCustomAbrController } from '#playback-core/abr/createCustomAbrController';

describe('createCustomAbrController', () => {
  it('estimates bandwidth via Dual-EWMA, enforces HDCP/TV caps, dampens on stall, and selects BOLA variants', () => {
    const eventBus = createEventBus();
    const events: string[] = [];
    eventBus.on('abr:variant-selected', () => events.push('selected'));
    eventBus.on('abr:stall-throttled', () => events.push('throttled'));

    let clock = 0;
    const abr = createCustomAbrController({
      maxBitrateKbps: 10000,
      hdcpVersion: 'hdcp-2.2',
      switchIntervalMs: 4000,
      now: () => clock,
      eventBus,
    });

    abr.setVariants([
      { id: 'v480', bandwidthBps: 1_200_000, height: 480 },
      { id: 'v1080', bandwidthBps: 4_500_000, height: 1080 },
      { id: 'v4k', bandwidthBps: 12_000_000, height: 2160 },
    ]);

    for (let i = 0; i < 6; i += 1) {
      abr.segmentDownloaded(1000, 1_500_000);
    }
    const chosen = abr.chooseVariant(16, true);
    assert.equal(chosen?.id, 'v1080');
    assert.ok(events.includes('selected'));

    abr.setHdcpVersion('hdcp-1.4');
    assert.equal(abr.getTelemetry().effectiveMaxHeight, 1080);

    abr.recordRebufferStall();
    assert.ok(events.includes('throttled'));
    assert.ok(abr.getTelemetry().stallPenaltyFactor < 1);

    clock += 5000;
    abr.reset();
    assert.equal(abr.getTelemetry().switchCount, 0);
  });
});
