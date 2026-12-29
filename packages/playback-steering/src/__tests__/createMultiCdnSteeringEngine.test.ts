import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createMultiCdnSteeringEngine } from '#playback-steering/createMultiCdnSteeringEngine';

describe('createMultiCdnSteeringEngine', () => {
  it('validates pathways, fails over on consecutive 5xx errors, and refreshes steering manifests', async () => {
    assert.throws(() => createMultiCdnSteeringEngine({ pathways: [] }), TypeError);

    const bus = createEventBus();
    const switches: unknown[] = [];
    bus.on('cdn:pathway-switched', (ev) => switches.push(ev));

    let clock = 1000;
    const steering = createMultiCdnSteeringEngine({
      pathways: [
        { id: 'cdn-a', baseUrl: 'https://a.cdn.example/', priority: 0 },
        { id: 'cdn-b', baseUrl: 'https://b.cdn.example/', priority: 1 },
      ],
      consecutiveErrorFailover: 2,
      cooldownMs: 5000,
      now: () => clock,
      eventBus: bus,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ 'PATHWAY-PRIORITY': ['cdn-a', 'cdn-b'] }),
      }),
    });

    assert.equal(steering.resolveSegmentUrl('/seg-1.m4s'), 'https://a.cdn.example/seg-1.m4s');
    steering.recordSegmentSample({ pathwayId: 'cdn-a', ok: false, status: 503 });
    const failover = steering.recordSegmentSample({ pathwayId: 'cdn-a', ok: false, status: 503 });
    assert.equal(failover.switched, true);
    assert.equal(failover.activePathwayId, 'cdn-b');

    clock += 6000;
    assert.equal(await steering.refreshSteeringManifest('https://steer.example/v1'), true);
    assert.equal(steering.getActivePathway().id, 'cdn-a');
    assert.equal(steering.getHealthSnapshot().length, 2);
    assert.equal(switches.length, 2);
  });
});
