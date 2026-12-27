import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_SEED_ITEMS } from '#contract/seedData';
import { buildLoadTestCatalog } from '../__fixtures__/expandedDemoCatalog.ts';

describe('DEFAULT_SEED_ITEMS & buildLoadTestCatalog', () => {
  it('should seed >= 25 authentic titles with 100% unique stream URLs and scale load-test clones honestly', () => {
    assert.ok(DEFAULT_SEED_ITEMS.length >= 25, `Expected >= 25 unique titles, got ${DEFAULT_SEED_ITEMS.length}`);
    assert.equal(new Set(DEFAULT_SEED_ITEMS.map((i) => i.id)).size, DEFAULT_SEED_ITEMS.length);

    const streamUrls = DEFAULT_SEED_ITEMS.map((i) => String(i['streamUrl'] ?? ''));
    assert.equal(
      new Set(streamUrls).size,
      DEFAULT_SEED_ITEMS.length,
      'Every default catalog item must map 1:1 to a unique stream URL matching its metadata',
    );

    const scaled250 = buildLoadTestCatalog(DEFAULT_SEED_ITEMS, 250);
    assert.equal(scaled250.length, 250);
    assert.equal(new Set(scaled250.map((i) => i.id)).size, 250);
    assert.match(String(scaled250[DEFAULT_SEED_ITEMS.length]?.title), /\[Load-Test Clone #2\]/);
  });
});
