import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildReadableSeriesDetails } from '../readableDetailsMapper.ts';
import {
  isReadableCatalogKind,
  resolveAdjacentChapter,
  resolveReadableCatalogItem,
  resolveSeriesForItem,
  type ReadableCatalogItemLike,
} from '../resolveReadableItem.ts';

const SAMPLE_READABLES: ReadonlyArray<ReadableCatalogItemLike> = [
  {
    id: 'series-1',
    title: 'Pepper&Carrot',
    kind: 'ComicSeries',
    category: 'comics',
    readingDirection: 'ltr',
    license: 'CC-BY 4.0',
    attribution: 'David Revoy — CC-BY 4.0',
    posterUrl: 'https://example.com/pc-cover.jpg',
    chapters: [
      {
        id: 'ch-1',
        title: 'Episode 1',
        chapterNumber: 1,
        pages: [{ index: 0, imageUrl: 'https://example.com/p1.jpg' }],
      },
      {
        id: 'ch-2',
        title: 'Episode 2',
        chapterNumber: 2,
        pages: [{ index: 0, imageUrl: 'https://example.com/p2.jpg' }],
      },
    ],
  },
  {
    id: 'ch-1',
    title: 'Episode 1',
    kind: 'ComicChapter',
    category: 'comics',
    seriesId: 'series-1',
    parentId: 'series-1',
    seriesName: 'Pepper&Carrot',
    chapterNumber: 1,
    readingDirection: 'ltr',
    pages: [{ index: 0, imageUrl: 'https://example.com/p1.jpg' }],
  },
  {
    id: 'ch-2',
    title: 'Episode 2',
    kind: 'ComicChapter',
    category: 'comics',
    seriesId: 'series-1',
    parentId: 'series-1',
    seriesName: 'Pepper&Carrot',
    chapterNumber: 2,
    readingDirection: 'ltr',
    pages: [{ index: 0, imageUrl: 'https://example.com/p2.jpg' }],
  },
];

describe('app-kit/catalog/resolveReadableItem', () => {
  it('identifies readable catalog kinds', () => {
    assert.equal(isReadableCatalogKind('ComicSeries'), true);
    assert.equal(isReadableCatalogKind('ComicChapter'), true);
    assert.equal(isReadableCatalogKind('Book'), true);
    assert.equal(isReadableCatalogKind('MOVIE'), false);
  });

  it('resolves chapters directly, from series ID, and across nested chapters', () => {
    const ch2 = resolveReadableCatalogItem(SAMPLE_READABLES, 'ch-2');
    assert.equal(ch2?.id, 'ch-2');
    assert.equal(ch2?.seriesName, 'Pepper&Carrot');
    assert.equal(ch2?.readingDirection, 'ltr');

    const fromSeries = resolveReadableCatalogItem(SAMPLE_READABLES, 'series-1');
    assert.equal(fromSeries?.id, 'ch-1');

    const nestedOnly = resolveReadableCatalogItem([SAMPLE_READABLES[0]!], 'ch-2');
    assert.equal(nestedOnly?.id, 'ch-2');
    assert.equal(nestedOnly?.seriesId, 'series-1');
  });

  it('resolves adjacent prev/next chapters and parent series', () => {
    assert.equal(resolveAdjacentChapter(SAMPLE_READABLES, 'ch-1', 'next')?.id, 'ch-2');
    assert.equal(resolveAdjacentChapter(SAMPLE_READABLES, 'ch-2', 'prev')?.id, 'ch-1');
    assert.equal(resolveAdjacentChapter(SAMPLE_READABLES, 'ch-1', 'prev'), null);
    assert.equal(resolveAdjacentChapter(SAMPLE_READABLES, 'ch-2', 'next'), null);
    assert.equal(resolveSeriesForItem(SAMPLE_READABLES, 'ch-2')?.id, 'series-1');
  });

  it('builds series and chapter details payloads with breadcrumbs and chapter list', () => {
    const seriesDetails = buildReadableSeriesDetails(
      { ...SAMPLE_READABLES[0]!, kind: 'ComicSeries', category: 'comics' },
      SAMPLE_READABLES,
      false,
    );
    assert.equal(seriesDetails.episodes?.length, 2);
    assert.equal(seriesDetails.breadcrumbs[1]?.path, '/comics');

    const chapterDetails = buildReadableSeriesDetails(
      { ...SAMPLE_READABLES[2]!, kind: 'ComicChapter', category: 'comics' },
      SAMPLE_READABLES,
      true,
    );
    assert.equal(chapterDetails.breadcrumbs[2]?.path, '/details/series-1');
    assert.equal(chapterDetails['parentSeriesId'], 'series-1');
  });
});
