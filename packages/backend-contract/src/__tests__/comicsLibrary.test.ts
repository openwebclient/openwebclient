import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OPEN_COMICS_AND_MANGA_LIBRARY } from '#contract/comicsLibrary';

describe('OPEN_COMICS_AND_MANGA_LIBRARY', () => {
  it('should provide 6 full-length comic & manga volumes (132 total pages) across RTL and LTR directions', () => {
    assert.equal(OPEN_COMICS_AND_MANGA_LIBRARY.length, 6);

    let totalPages = 0;
    const directions = new Set<string>();

    for (const vol of OPEN_COMICS_AND_MANGA_LIBRARY) {
      assert.ok(vol.pages.length >= 20, `${vol.id} must have >= 20 pages, got ${vol.pages.length}`);
      assert.equal(vol.format, 'cbz');
      assert.ok(vol.pages[0]?.imageUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
      directions.add(vol.readingDirection);
      totalPages += vol.pages.length;
    }

    assert.equal(totalPages, 132);
    assert.deepEqual([...directions].sort(), ['ltr', 'rtl']);
  });
});
