import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildWorkbenchLoadItems,
  SAMPLE_ITEMS,
  WORKBENCH_DEMO_STREAM,
} from '../sampleItems.ts';

describe('workbench/sampleItems', () => {
  it('hydrates sample items and deterministic load-test catalogs', () => {
    assert.ok(WORKBENCH_DEMO_STREAM.startsWith('https://'));
    assert.ok(SAMPLE_ITEMS.length > 0);
    assert.ok(SAMPLE_ITEMS[0]?.posterUrl?.includes('artwork/'));

    const expanded = buildWorkbenchLoadItems(60);
    assert.ok(expanded.length >= 60);
  });
});
