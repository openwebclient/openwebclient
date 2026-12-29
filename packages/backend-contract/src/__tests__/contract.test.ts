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
});
