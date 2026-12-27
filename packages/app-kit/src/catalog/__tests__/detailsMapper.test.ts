import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCollectionDetailsPayload, formatCatalogDurationLabel } from '../detailsMapper.ts';

describe('app-kit/catalog/detailsMapper', () => {
  it('formats duration labels and builds collection details payloads with fallbacks', () => {
    assert.equal(formatCatalogDurationLabel({ durationLabel: '45m', durationSec: 100 }), '45m');
    assert.equal(formatCatalogDurationLabel({ isLive: true }), 'LIVE');
    assert.equal(formatCatalogDurationLabel({ durationSec: 1440 }), '24m');
    assert.equal(formatCatalogDurationLabel({}), undefined);

    const payload = buildCollectionDetailsPayload({
      id: 'col-anime',
      title: 'Open Anime',
      items: [{ id: 'a1', title: 'Item 1', posterUrl: 'https://img.example/a1.jpg', backdropUrl: 'https://img.example/b1.jpg' }],
    });
    assert.equal(payload.contentKind, 'collection');
    assert.equal(payload.posterUrl, 'https://img.example/a1.jpg');
    assert.equal(payload.breadcrumbs.length, 3);
    assert.equal(payload.genres[0], 'Open Anime');

    const emptyPayload = buildCollectionDetailsPayload({ id: 'empty', title: 'Empty', items: [] });
    assert.equal(emptyPayload.posterUrl, undefined);
    assert.ok(emptyPayload.synopsis.includes('0 curated titles'));
  });
});
