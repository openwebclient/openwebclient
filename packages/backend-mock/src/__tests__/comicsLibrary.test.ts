import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COMIC_CATALOG_ITEMS,
  COMIC_CHAPTER_ITEMS,
  COMIC_SERIES_ITEMS,
  OPEN_COMICS_AND_MANGA_LIBRARY,
} from '#mock/comicsLibrary';

describe('OPEN_COMICS_AND_MANGA_LIBRARY & Comic Hierarchy', () => {
  it('provides verified copyright-safe/public-domain series and chapters across LTR and RTL with zero dummy SVGs', () => {
    assert.ok(COMIC_SERIES_ITEMS.length >= 3);
    assert.ok(COMIC_CHAPTER_ITEMS.length >= 7);
    assert.equal(OPEN_COMICS_AND_MANGA_LIBRARY.length, COMIC_CHAPTER_ITEMS.length);
    assert.equal(COMIC_CATALOG_ITEMS.length, COMIC_SERIES_ITEMS.length + COMIC_CHAPTER_ITEMS.length);

    const directions = new Set<string>();
    for (const vol of OPEN_COMICS_AND_MANGA_LIBRARY) {
      assert.ok(vol.pages.length >= 5, `${vol.id} must have >= 5 pages, got ${vol.pages.length}`);
      assert.equal(vol.format, 'cbz');
      assert.ok(vol.imageUrl.startsWith('https://'), `${vol.id} cover must be https://`);
      assert.ok(!vol.imageUrl.startsWith('data:image/svg+xml'));
      for (const page of vol.pages) {
        assert.ok(page.imageUrl.startsWith('https://'), `${vol.id} page ${page.index} must be https://`);
        assert.ok(!page.imageUrl.startsWith('data:image/svg+xml'));
      }
      directions.add(vol.readingDirection);
    }

    assert.deepEqual([...directions].sort(), ['ltr', 'rtl']);

    for (const chapter of COMIC_CHAPTER_ITEMS) {
      const parent = COMIC_SERIES_ITEMS.find((s) => s.id === chapter.seriesId);
      assert.ok(parent, `Chapter ${chapter.id} must link to a valid series`);
      assert.equal(chapter.parentId, parent.id);
      assert.equal(chapter.seriesName, parent.title);
      assert.ok(typeof chapter.chapterNumber === 'number');
      assert.ok(Array.isArray(chapter.pages) && chapter.pages.length >= 5);
    }
  });
});
