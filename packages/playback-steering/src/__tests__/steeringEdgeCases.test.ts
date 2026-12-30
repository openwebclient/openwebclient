import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseCmsdHeaders, parseSteeringManifestJson } from '#playback-steering/cmsdAndManifestParser';
import { createMultiCdnSteeringEngine } from '#playback-steering/createMultiCdnSteeringEngine';

describe('CTA-5006 & Multi-CDN Steering Edge Cases', () => {
  it('rejects malformed steering JSON manifests and extracts TTL + PATHWAY-CLONING', () => {
    for (const bad of [null, undefined, 'str', 42, [], {}, { 'PATHWAY-PRIORITY': [] }, { 'PATHWAY-PRIORITY': [123, ''] }]) {
      assert.equal(parseSteeringManifestJson(bad), null);
    }
    assert.equal(parseSteeringManifestJson({ VERSION: 2, 'PATHWAY-PRIORITY': ['CDN-A'] }), null);
    assert.equal(parseSteeringManifestJson({ VERSION: '1', 'PATHWAY-PRIORITY': ['CDN-A'] }), null);

    const parsed = parseSteeringManifestJson({
      VERSION: 1,
      TTL: 60,
      'RELOAD-URI': '  ',
      'PATHWAY-PRIORITY': ['CDN-A-CLONE', 'CDN-A'],
      'PATHWAY-CLONING': [
        { 'BASE-ID': 'CDN-A', ID: 'CDN-A-CLONE', 'URI-REPLACEMENT': { HOST: 'edge2.cdn-a.example' } },
        { 'BASE-ID': '', ID: 'BAD' },
      ],
    });
    assert.equal(parsed?.ttlSeconds, 60);
    assert.equal(parsed?.reloadUri, undefined);
    assert.equal(parsed?.cloning?.length, 1);
    assert.equal(parsed?.cloning?.[0]?.ID, 'CDN-A-CLONE');
  });

  it('parses CMSD etp, rtt, mb, dl edge headers and rejects empty or negative numbers', () => {
    const hints = parseCmsdHeaders({
      cmsdStatic: 'br=4500,etp=5000',
      cmsdDynamic: 'etp="9500";rtt=18;mb=6000;dl=120;rd=9',
    });
    assert.equal(hints.encodedBitrateKbps, 4500);
    assert.equal(hints.estimatedThroughputKbps, 9500);
    assert.equal(hints.rttMs, 18);
    assert.equal(hints.maxSuggestedBitrateKbps, 6000);
    assert.equal(hints.deadlineMs, 120);
    assert.equal(hints.responseDelayMs, 9);
    assert.equal(hints.cacheHit, true);

    const invalid = parseCmsdHeaders({ cmsdDynamic: 'etp=;rtt=-5;dl=NaN;mb=abc;n' });
    assert.equal(invalid.estimatedThroughputKbps, undefined);
    assert.equal(invalid.rttMs, undefined);
    assert.equal(invalid.deadlineMs, undefined);
    assert.equal(invalid.maxSuggestedBitrateKbps, undefined);
    assert.equal(invalid.cacheHit, false);
  });

  it('tracks TTL expiry, resolves relative RELOAD-URI, and activates PATHWAY-CLONING', async () => {
    let clock = 10_000;
    const requestedUrls: string[] = [];
    const responses = [
      {
        ok: true,
        status: 200,
        json: async () => ({
          VERSION: 1,
          TTL: 30,
          'RELOAD-URI': '/v2/steer?token=abc',
          'PATHWAY-PRIORITY': ['cdn-a-clone', 'cdn-a'],
          'PATHWAY-CLONING': [
            { 'BASE-ID': 'cdn-a', ID: 'cdn-a-clone', 'URI-REPLACEMENT': { HOST: 'clone.cdn-a.example' } },
            { 'BASE-ID': 'missing', ID: 'ignored' },
          ],
        }),
      },
      { ok: false, status: 503, json: async () => ({}) },
    ];

    const engine = createMultiCdnSteeringEngine({
      pathways: [{ id: 'cdn-a', baseUrl: 'https://origin.cdn-a.example/media' }],
      steeringServerUrl: 'https://steer.example/v1/init',
      now: () => clock,
      fetchImpl: async (url) => {
        requestedUrls.push(url);
        return responses.shift() ?? { ok: false, status: 500, json: async () => ({}) };
      },
    });

    assert.equal(engine.isManifestExpired(), false);
    assert.equal(await engine.refreshSteeringManifest(), true);
    assert.equal(engine.getActivePathway().id, 'cdn-a-clone');
    assert.equal(engine.resolveSegmentUrl('seg-1.m4s'), 'https://clone.cdn-a.example/media/seg-1.m4s');
    assert.equal(engine.isManifestExpired(), false);

    clock += 30_000;
    assert.equal(engine.isManifestExpired(), true);
    assert.equal(await engine.refreshSteeringManifest(), false);
    assert.deepEqual(requestedUrls, ['https://steer.example/v1/init', 'https://steer.example/v2/steer?token=abc']);
  });

  it('enforces multi-CDN circuit-breaker hysteresis, 429/error-rate failover, and stall backoff', () => {
    let clock = 100_000;
    const engine = createMultiCdnSteeringEngine({
      pathways: [
        { id: 'cdn-a', baseUrl: 'https://a.example', priority: 0 },
        { id: 'cdn-b', baseUrl: 'https://b.example', priority: 1 },
      ],
      cooldownMs: 10_000,
      consecutiveErrorFailover: 2,
      errorThresholdRate: 0.25,
      now: () => clock,
    });

    // 3 healthy samples followed by 1x 429 -> errorRate 1/4 = 0.25 >= 0.25 triggers failover.
    for (let i = 0; i < 3; i += 1) {
      assert.equal(engine.recordSegmentSample({ pathwayId: 'cdn-a', ok: true, status: 200 }).switched, false);
    }
    const rateFail = engine.recordSegmentSample({ pathwayId: 'cdn-a', ok: false, status: 429 });
    assert.equal(rateFail.switched, true);
    assert.equal(rateFail.activePathwayId, 'cdn-b');

    // Cooldown prevents premature switchback even on healthy samples.
    clock += 2000;
    assert.equal(engine.recordSegmentSample({ pathwayId: 'cdn-b', ok: true, status: 200 }).switched, false);

    // Unknown pathway is a safe no-op; 2 stalls on active pathway switch back.
    assert.equal(engine.recordStall('unknown').switched, false);
    assert.equal(engine.recordStall('cdn-b').switched, false);
    clock += 25_000;
    const secondStall = engine.recordStall('cdn-b');
    assert.equal(secondStall.switched, true);
    assert.equal(secondStall.activePathwayId, 'cdn-a');
  });

  it('resets consecutive error counter on 200 OK before hitting failover threshold', () => {
    const engine = createMultiCdnSteeringEngine({
      pathways: [
        { id: 'cdn-a', baseUrl: 'https://a.example', priority: 0 },
        { id: 'cdn-b', baseUrl: 'https://b.example', priority: 1 },
      ],
      cooldownMs: 60_000,
      consecutiveErrorFailover: 2,
      errorThresholdRate: 0.9,
      now: () => 10_000,
    });

    // Give cdn-b one prior error so health-optimization doesn't switch on a single cdn-a 200 OK.
    engine.recordSegmentSample({ pathwayId: 'cdn-b', ok: false, status: 500 });
    assert.equal(engine.recordSegmentSample({ pathwayId: 'cdn-a', ok: false, status: 503 }).switched, false);
    assert.equal(engine.recordSegmentSample({ pathwayId: 'cdn-a', ok: true, status: 200 }).switched, false);
    assert.equal(engine.recordSegmentSample({ pathwayId: 'cdn-a', ok: false, status: 503 }).switched, false);
    const secondConsecutive = engine.recordSegmentSample({ pathwayId: 'cdn-a', ok: false, status: 503 });
    assert.equal(secondConsecutive.switched, true);
    assert.equal(secondConsecutive.activePathwayId, 'cdn-b');
  });
});
