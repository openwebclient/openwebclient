import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OTT_BASE_ITEMS } from '../backendOttItems.ts';

describe('workbench/bridges/backendOttItems', () => {
  it('builds curated OTT catalog items with cinema data-URI artwork and stream URLs', () => {
    assert.ok(OTT_BASE_ITEMS.length >= 6);
    for (const item of OTT_BASE_ITEMS) {
      assert.ok(item.id.startsWith('ott-'));
      assert.ok(item.streamUrl.startsWith('https://'));
      assert.ok(item.posterUrl?.startsWith('data:image/svg+xml'));
    }
  });
});
