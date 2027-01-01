import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CATALOG_CATEGORY_ID,
  CATALOG_CATEGORY_IDS,
  CATALOG_CATEGORY_LABELS,
  CATALOG_GENRE_FILTERS,
  CATALOG_LOAD_TEST_SCALES,
  CATALOG_STREAM_FORMAT,
  CATALOG_STREAM_FORMATS,
  inferCatalogCategory,
  isCatalogCategoryId,
  isCatalogStreamFormat,
  normalizeStreamFormat,
  readClosestDataAttr,
} from '../catalogGenres.ts';

describe('app-kit/catalog/catalogGenres', () => {
  it('classifies genre arrays and normalizes stream formats', () => {
    assert.ok(CATALOG_GENRE_FILTERS.length >= 8);
    assert.ok(CATALOG_LOAD_TEST_SCALES.some(([n]) => n === 500));
    assert.equal(CATALOG_CATEGORY_LABELS.anime, 'Open Anime & Classic Animation');

    assert.equal(inferCatalogCategory(['Sci-Fi'], true), 'live');
    assert.equal(inferCatalogCategory(['Classic Boxing', 'Sport']), 'combat');
    assert.equal(inferCatalogCategory(['Film Noir']), 'noir');
    assert.equal(inferCatalogCategory(['Acoustic Concert']), 'music');
    assert.equal(inferCatalogCategory(['Sports Arena']), 'sports');
    assert.equal(inferCatalogCategory(['Classic Anime']), 'anime');
    assert.equal(inferCatalogCategory(['Space Documentary']), 'documentary');
    assert.equal(inferCatalogCategory(undefined), 'scifi');

    assert.equal(Object.isFrozen(CATALOG_CATEGORY_ID), true);
    assert.equal(Object.isFrozen(CATALOG_CATEGORY_IDS), true);
    assert.equal(isCatalogCategoryId(CATALOG_CATEGORY_ID.ANIME), true);
    assert.equal(isCatalogCategoryId(CATALOG_CATEGORY_ID.LIVE), true);
    assert.equal(isCatalogCategoryId('unknown'), false);

    assert.equal(Object.isFrozen(CATALOG_STREAM_FORMAT), true);
    assert.equal(Object.isFrozen(CATALOG_STREAM_FORMATS), true);
    assert.equal(isCatalogStreamFormat(CATALOG_STREAM_FORMAT.HLS), true);
    assert.equal(isCatalogStreamFormat('mkv'), false);
    assert.equal(normalizeStreamFormat('hls'), CATALOG_STREAM_FORMAT.HLS);
    assert.equal(normalizeStreamFormat('DIRECT'), CATALOG_STREAM_FORMAT.DIRECT);
    assert.equal(normalizeStreamFormat('unknown'), CATALOG_STREAM_FORMAT.DASH);
  });

  it('reads closest element dataset attribute safely from DOM-like event targets', () => {
    assert.equal(readClosestDataAttr(null, 'button[data-cat]', 'cat'), undefined);
    const btn = { dataset: { cat: 'anime' } };
    const holder: object = { target: { closest: (sel: string) => (sel === 'button[data-cat]' ? btn : null) } };
    const target: EventTarget = Reflect.get(holder, 'target');
    assert.equal(readClosestDataAttr(target, 'button[data-cat]', 'cat'), 'anime');
    assert.equal(readClosestDataAttr(target, 'button[data-missing]', 'cat'), undefined);
  });
});
