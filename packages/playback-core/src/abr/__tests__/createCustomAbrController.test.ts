import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createCustomAbrController } from '#playback-core/abr/createCustomAbrController';

const VARIANTS = [
  { id: 'v480', bandwidthBps: 1_200_000, height: 480 },
  { id: 'v1080', bandwidthBps: 4_500_000, height: 1080 },
  { id: 'v4k', bandwidthBps: 12_000_000, height: 2160 },
] as const;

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

    abr.setVariants(VARIANTS);
    for (let i = 0; i < 6; i += 1) abr.segmentDownloaded(1000, 1_500_000);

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

  it('enforces switchIntervalMs hysteresis on step-ups while allowing immediate emergency step-downs', () => {
    let clock = 0;
    const abr = createCustomAbrController({
      defaultBandwidthBps: 1_500_000,
      minBufferSec: 4,
      targetBufferSec: 20,
      switchIntervalMs: 4000,
      now: () => clock,
    });
    abr.setVariants(VARIANTS);

    // Initial selection at t=0 picks v480
    assert.equal(abr.chooseVariant(12)?.id, 'v480');
    assert.equal(abr.getTelemetry().switchCount, 1);

    // Bandwidth surges, but only 2000ms elapsed (< 4000ms) -> hysteresis holds v480
    for (let i = 0; i < 10; i += 1) abr.segmentDownloaded(1000, 2_000_000);
    clock = 2000;
    assert.equal(abr.chooseVariant(18, false)?.id, 'v480');
    assert.equal(abr.getTelemetry().switchCount, 1);

    // Once switchIntervalMs elapses, step-up to v1080 is allowed
    clock = 4000;
    assert.equal(abr.chooseVariant(18, false)?.id, 'v1080');
    assert.equal(abr.getTelemetry().switchCount, 2);

    // Emergency step-down when buffer drops below minBufferSec is NOT blocked by switchIntervalMs
    clock = 4100;
    assert.equal(abr.chooseVariant(2, false)?.id, 'v480');
    assert.equal(abr.getTelemetry().switchCount, 3);

    // force=true bypasses hysteresis for immediate step-up
    clock = 4200;
    assert.equal(abr.chooseVariant(18, true)?.id, 'v1080');
    assert.equal(abr.getTelemetry().switchCount, 4);
  });

  it('applies CMSD bitrate caps, ignores invalid samples, and handles empty or replaced variants', () => {
    const abr = createCustomAbrController({ defaultBandwidthBps: 8_000_000 });
    assert.equal(abr.chooseVariant(10), null);

    abr.setVariants(VARIANTS);
    abr.segmentDownloaded(0, 1000);
    abr.segmentDownloaded(1000, -5);
    abr.segmentDownloaded(1000, 2_000_000, 2000); // CMSD cap = 2000 kbps

    assert.equal(abr.getTelemetry().effectiveMaxBandwidthBps, 2_000_000);
    assert.equal(abr.chooseVariant(18, true)?.id, 'v480');

    // Removing active variant clears activeVariantId
    abr.setVariants([VARIANTS[1]]);
    assert.equal(abr.getTelemetry().activeVariantId, null);
  });
});
