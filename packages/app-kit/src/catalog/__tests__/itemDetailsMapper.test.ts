import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCatalogCollectionDetails, buildCatalogItemDetails } from '../itemDetailsMapper.ts';

describe('app-kit/catalog/itemDetailsMapper', () => {
  it('maps series item details with custom categoryLabels and libraryPathPrefix', () => {
    const details = buildCatalogItemDetails(
      {
        id: 's-1',
        title: 'Mecha Horizon',
        kind: 'SERIES',
        category: 'anime',
        synopsis: 'Robots.',
      },
      true,
      {
        categoryLabels: { anime: 'Anime Hub' },
        libraryPathPrefix: '/cat/',
      },
    );
    assert.equal(details.contentKind, 'series');
    assert.equal(details.inWatchlist, true);
    assert.equal(details.breadcrumbs[1]?.label, 'Anime Hub');
    assert.equal(details.breadcrumbs[1]?.path, '/cat/anime');
    assert.equal(details.episodes?.length, 3);
  });

  it('maps collection details with filtered items', () => {
    const col = buildCatalogCollectionDetails(
      'scifi',
      [
        { id: '1', title: 'A', kind: 'MOVIE', category: 'scifi' },
        { id: '2', title: 'B', kind: 'MOVIE', category: 'noir' },
      ],
      { categoryLabels: { scifi: 'Sci-Fi Vault' } },
    );
    assert.equal(col.title, 'Sci-Fi Vault');
    assert.equal(col.collectionItems.length, 1);
    assert.equal(col.collectionItems[0]?.id, '1');
  });
});
