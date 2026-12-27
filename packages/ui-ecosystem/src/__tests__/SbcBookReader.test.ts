import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBookReader, type BookReaderState } from '@openwebclient/ui-ecosystem/SbcBookReader';

function makeState(overrides: Partial<BookReaderState> = {}): BookReaderState {
  return {
    title: 'Iron Fist Dojo #1',
    format: 'cbz',
    readingDirection: 'rtl',
    readingMode: 'single',
    currentPage: 2,
    zoomPct: 100,
    pages: Array.from({ length: 24 }, (_, idx) => ({
      index: idx,
      chapterTitle: `Page ${idx + 1}`,
      text: `Panel text ${idx + 1}`,
    })),
    ...overrides,
  };
}

describe('SbcBookReader', () => {
  it('should instantiate SbcBookReader cleanly with default state and update bookState deterministically', () => {
    const reader = new SbcBookReader();
    reader.bookState = makeState({ currentPage: 5, readingDirection: 'rtl' });

    assert.equal(reader.bookState.currentPage, 5);
    assert.equal(reader.bookState.readingDirection, 'rtl');
    assert.equal(reader.bookState.pages.length, 24);
  });
});
