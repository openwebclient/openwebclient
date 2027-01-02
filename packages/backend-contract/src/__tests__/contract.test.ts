import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_BACKEND_CAPABILITIES,
  REQUIRED_BACKEND_DOMAINS,
  assertMediaBackendContract,
  createCapabilityMap,
  normalizeMediaItem,
} from '#contract/contract';

describe('MediaBackendContract & normalizeMediaItem', () => {
  it('should validate required adapter domains and reject malformed objects', () => {
    assert.equal(REQUIRED_BACKEND_DOMAINS.length, 10);
    assert.equal(DEFAULT_BACKEND_CAPABILITIES.emailPasswordAuth, true);
    assert.equal(createCapabilityMap({ quickConnect: true }).quickConnect, true);

    const valid = Object.fromEntries([
      ['id', 'stub-adapter'],
      ['capabilities', createCapabilityMap()],
      ...REQUIRED_BACKEND_DOMAINS.map((domain) => [domain, {}]),
    ]);
    assert.equal(assertMediaBackendContract(valid), valid);
    assert.throws(() => assertMediaBackendContract({ id: 'broken' }), /capabilities/);
    assert.throws(
      () => assertMediaBackendContract({ id: 'broken', capabilities: {} }),
      /missing required domain/,
    );
  });

  it('should unify raw Jellyfin and OTT item DTOs into canonical MediaItem shape', () => {
    const jfItem = normalizeMediaItem({
      Id: 'jf-1',
      Name: 'Orbital Mechanics',
      Type: 'Movie',
      RunTimeTicks: 36_000_000_000,
    });
    const ottItem = normalizeMediaItem({
      id: 'ott-1',
      title: 'Deep Ocean',
      kind: 'DOCUMENTARY',
      durationSec: 1800,
    });

    assert.equal(jfItem.id, 'jf-1');
    assert.equal(jfItem.title, 'Orbital Mechanics');
    assert.equal(jfItem.durationSec, 3600);
    assert.equal(ottItem.id, 'ott-1');
    assert.equal(ottItem.durationSec, 1800);
  });

  it('should preserve optional seriesId, seasonId, seriesName, and seasonName in normalizeMediaItem', () => {
    const jfEp = normalizeMediaItem({
      Id: 'ep-10',
      Name: 'Episode 10',
      Type: 'Episode',
      SeriesId: 'series-1',
      SeasonId: 'season-2',
      SeriesName: 'Test Series',
      SeasonName: 'Season 2',
    });
    assert.equal(jfEp.seriesId, 'series-1');
    assert.equal(jfEp.seasonId, 'season-2');
    assert.equal(jfEp.seriesName, 'Test Series');
    assert.equal(jfEp.seasonName, 'Season 2');

    const camelEp = normalizeMediaItem({
      id: 'ep-11',
      title: 'Episode 11',
      seriesId: 'series-c',
      seasonId: 'season-c',
      seriesName: 'Camel Series',
      seasonName: 'Season C',
    });
    assert.equal(camelEp.seriesId, 'series-c');
    assert.equal(camelEp.seasonId, 'season-c');
    assert.equal(camelEp.seriesName, 'Camel Series');
    assert.equal(camelEp.seasonName, 'Season C');
  });
});
