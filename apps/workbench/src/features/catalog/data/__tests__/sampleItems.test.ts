import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  appendWorkbenchLoadClones,
  buildWorkbenchLoadItems,
  SAMPLE_ITEMS,
  WORKBENCH_DEMO_STREAM,
} from '../sampleItems.ts';

describe('workbench/sampleItems', () => {
  it('hydrates sample items and deterministic load-test catalogs', () => {
    assert.ok(WORKBENCH_DEMO_STREAM.startsWith('https://'));
    assert.equal(SAMPLE_ITEMS.length, 29);
    assert.ok(SAMPLE_ITEMS[0]?.posterUrl?.includes('artwork/'));

    const expanded = buildWorkbenchLoadItems(60);
    assert.ok(expanded.length >= 60);
  });

  it('appendWorkbenchLoadClones adds exact 108 / 250 / 500 clones on 29-item mock and 54-item live catalogs', () => {
    for (const scale of [108, 250, 500]) {
      const mockScaled = appendWorkbenchLoadClones(SAMPLE_ITEMS, scale);
      assert.equal(mockScaled.length, 29 + scale);
      assert.equal(new Set(mockScaled.map((i) => i.id)).size, 29 + scale);
      assert.match(mockScaled[29]?.title ?? '', /\[Load-Test Clone #2\]/);
    }

    const live54 = Array.from({ length: 54 }, (_, idx) => ({
      ...SAMPLE_ITEMS[idx % SAMPLE_ITEMS.length]!,
      id: `live-wb-${idx + 1}`,
      title: `Live Workbench ${idx + 1}`,
    }));
    for (const scale of [108, 250, 500]) {
      const liveScaled = appendWorkbenchLoadClones(live54, scale);
      assert.equal(liveScaled.length, 54 + scale);
      assert.equal(new Set(liveScaled.map((i) => i.id)).size, 54 + scale);
    }
  });
});
