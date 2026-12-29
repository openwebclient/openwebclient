import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBookReader } from '#src/index.js';
import { mountComponent } from '#test-harness';
import { renderReaderView } from '../readerView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/readerView', () => {
  it('resolves deep-linked chapter /reader/:id and hydrates <sbc-book-reader>', () => {
    const { el: bookReaderEl, root } = mountComponent(SbcBookReader);

    renderReaderView(
      createViewTestContext({
        route: '/reader/comic-hokusai-manga-vol05',
        params: { id: 'comic-hokusai-manga-vol05' },
        els: { bookReaderEl },
      }),
    );

    assert.equal(bookReaderEl.bookState.chapterId, 'comic-hokusai-manga-vol05');
    assert.equal(bookReaderEl.bookState.readingDirection, 'rtl');
    assert.equal(bookReaderEl.bookState.seriesId, 'comic-series-hokusai-manga');
    assert.ok((bookReaderEl.bookState.chapters?.length ?? 0) >= 2);
    assert.ok(root.innerHTML.includes('Hokusai Manga'));
    bookReaderEl.disconnectedCallback();
  });
});
