import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_SEED_ITEMS } from '#mock/seedData';
import { appendLoadTestClones, buildLoadTestCatalog } from '../seed/expandedDemoCatalog.ts';

describe('DEFAULT_SEED_ITEMS & buildLoadTestCatalog', () => {
  it('should seed 29 authentic titles with 100% unique stream URLs and scale load-test clones honestly', () => {
    assert.equal(DEFAULT_SEED_ITEMS.length, 29, `Expected 29 unique titles, got ${DEFAULT_SEED_ITEMS.length}`);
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

  it('appendLoadTestClones adds exact 108 clones on both 29-item and 54-item/120-item inputs', () => {
    const mockPlus108 = appendLoadTestClones(DEFAULT_SEED_ITEMS, 108);
    assert.equal(mockPlus108.length, 29 + 108);
    assert.equal(new Set(mockPlus108.map((i) => i.id)).size, 29 + 108);

    const live54 = Array.from({ length: 54 }, (_, idx) => ({
      ...DEFAULT_SEED_ITEMS[idx % DEFAULT_SEED_ITEMS.length]!,
      id: `live-${idx + 1}`,
      title: `Live Item ${idx + 1}`,
    }));
    const live54Plus108 = appendLoadTestClones(live54, 108);
    assert.equal(live54Plus108.length, 54 + 108);
    assert.equal(new Set(live54Plus108.map((i) => i.id)).size, 54 + 108);

    const live120 = Array.from({ length: 120 }, (_, idx) => ({
      ...DEFAULT_SEED_ITEMS[idx % DEFAULT_SEED_ITEMS.length]!,
      id: `live120-${idx + 1}`,
      title: `Live Item ${idx + 1}`,
    }));
    const live120Plus108 = appendLoadTestClones(live120, 108);
    assert.equal(live120Plus108.length, 120 + 108);
    assert.equal(new Set(live120Plus108.map((i) => i.id)).size, 120 + 108);
    assert.equal(appendLoadTestClones(live54, 0).length, 54);
  });
});
