import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isRichMediaExtension, RICH_MEDIA_CAPABILITY, type RichMediaExtension } from '../richMedia.ts';

describe('L1 RichMediaExtension (#169)', () => {
  it('validates RichMediaExtension for music albums, playlists, books, comics, and photos', async () => {
    const ext: RichMediaExtension = {
      async listMusicAlbums() {
        return [{ id: 'alb-1', title: 'Synth Horizon', artist: 'Open Band', tracks: [{ id: 't1', title: 'Intro', trackNumber: 1, durationSec: 180 }] }];
      },
      async listPlaylists() { return [{ id: 'pl-1', name: 'Focus', kind: 'audio', itemIds: ['t1'] }]; },
      async getBook(bookId) {
        return { id: bookId, title: 'Systems Manual', authors: ['A. Author'], format: 'epub', chapters: [{ id: 'ch1', title: 'Ch 1', order: 1, href: 'ch1.xhtml' }] };
      },
      async getComicArchive(comicId) {
        return { id: comicId, title: 'Space Issue #1', format: 'cbz', pageCount: 2, pageUrls: ['https://example.invalid/p1.jpg', 'https://example.invalid/p2.jpg'] };
      },
      async listPhotos() {
        return [{ id: 'ph-1', title: 'Nebula', width: 1920, height: 1080, url: 'https://example.invalid/photo.jpg' }];
      },
    };

    assert.equal(RICH_MEDIA_CAPABILITY, 'richMedia');
    assert.equal(isRichMediaExtension(ext), true);
    assert.equal((await ext.getBook('b1'))?.chapters.length, 1);
    assert.equal((await ext.getComicArchive('c1'))?.pageCount, 2);
    assert.equal(isRichMediaExtension({ listMusicAlbums: () => [] }), false);
  });
});
