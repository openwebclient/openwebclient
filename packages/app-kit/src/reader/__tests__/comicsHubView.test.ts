import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderSharedComicsHub, renderSharedComicsView } from '../comicsHubView.ts';
import type { ReadableCatalogItemLike } from '../../catalog/types.ts';

const SERIES_ITEMS: ReadonlyArray<ReadableCatalogItemLike> = [
  {
    id: 'series-ltr',
    title: 'Pepper&Carrot',
    kind: 'ComicSeries',
    readingDirection: 'ltr',
    license: 'CC-BY 4.0',
    attribution: 'David Revoy',
    posterUrl: 'https://example.com/pc.jpg',
    chapters: [{ id: 'ch-1', title: 'Episode 1', chapterNumber: 1 }],
  },
  {
    id: 'series-rtl',
    title: 'Hokusai Manga',
    kind: 'ComicSeries',
    readingDirection: 'rtl',
    license: 'Public Domain',
    attribution: 'Katsushika Hokusai',
    posterUrl: 'https://example.com/hm.jpg',
    chapters: [{ id: 'hm-1', title: 'Volume 5', chapterNumber: 5 }],
  },
];

describe('@openwebclient/app-kit/reader comicsHubView', () => {
  it('renders series cards with covers, LTR/RTL badges, and details/reader nav paths', () => {
    const host = { innerHTML: '' };
    renderSharedComicsHub(host, { seriesItems: SERIES_ITEMS, activeComicId: 'series-ltr' });
    assert.ok(host.innerHTML.includes('comic-series-card active'));
    assert.ok(host.innerHTML.includes('data-nav-path="/details/series-ltr"'));
    assert.ok(host.innerHTML.includes('data-nav-path="/reader/ch-1"'));
    assert.ok(host.innerHTML.includes('RTL'));
    assert.ok(host.innerHTML.includes('LTR'));
  });

  it('supports renderSharedComicsView with custom path prefixes', () => {
    const host = { innerHTML: '' };
    renderSharedComicsView({
      comicPickerEl: host,
      seriesItems: SERIES_ITEMS,
      detailsPathPrefix: '/titles/',
      readerPathPrefix: '/read/',
    });
    assert.ok(host.innerHTML.includes('data-nav-path="/titles/series-rtl"'));
    assert.ok(host.innerHTML.includes('data-nav-path="/read/hm-1"'));
  });
});
