import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeCdnPathwayScore,
  parseCmsdHeaders,
  parseContentSteeringManifest,
  parseSteeringManifestJson,
} from '#playback-steering/cmsdAndManifestParser';

describe('cmsdAndManifestParser', () => {
  it('parses HLS/DASH Content Steering directives, CTA-5006 CMSD headers, and steering JSON', () => {
    const hls = parseContentSteeringManifest('#EXT-X-CONTENT-STEERING:SERVER-URI="https://steer.example/v1",PATHWAY-ID="CDN-A"');
    assert.deepEqual(hls, { serverUri: 'https://steer.example/v1', defaultPathwayId: 'CDN-A', queryBeforeStart: false });

    const dash = parseContentSteeringManifest('<ContentSteering defaultServiceLocation="CDN-B" queryBeforeStart="true">https://steer.example/dash</ContentSteering>');
    assert.deepEqual(dash, { serverUri: 'https://steer.example/dash', defaultPathwayId: 'CDN-B', queryBeforeStart: true });

    const cmsd = parseCmsdHeaders({ cmsdStatic: 'br=4500', cmsdDynamic: 'etp=12000;mb=8000;rd=15;rtt=25' });
    assert.equal(cmsd.encodedBitrateKbps, 4500);
    assert.equal(cmsd.estimatedThroughputKbps, 12000);
    assert.equal(cmsd.maxSuggestedBitrateKbps, 8000);
    assert.equal(cmsd.cacheHit, true);

    const json = parseSteeringManifestJson({ 'PATHWAY-PRIORITY': ['CDN-B', 'CDN-A'], 'RELOAD-URI': 'https://steer.example/next' });
    assert.deepEqual(json, { priority: ['CDN-B', 'CDN-A'], reloadUri: 'https://steer.example/next' });

    const healthy = computeCdnPathwayScore(
      { requests: 10, errors: 0, avgTtfbMs: 40, ewmaThroughputKbps: 15000, stallCount: 0, priorityRank: 0, penalizedUntilMs: 0 },
      1000,
    );
    const penalized = computeCdnPathwayScore(
      { requests: 10, errors: 5, avgTtfbMs: 400, ewmaThroughputKbps: 1500, stallCount: 2, priorityRank: 1, penalizedUntilMs: 5000 },
      1000,
    );
    assert.ok(healthy > penalized);
  });
});
