import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBookReader } from '#src/index.js';
import { asDomDouble, mountComponent } from '#test-harness';
import { renderComicsView } from '../comicsView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/comicsView', () => {
  it('renders comic picker buttons and populates <sbc-book-reader>', () => {
    const { el: bookReaderEl, root } = mountComponent(SbcBookReader);
    const comicPickerEl = asDomDouble<HTMLElement>({ innerHTML: '' });

    renderComicsView(
      createViewTestContext({
        route: '/comics',
        els: { comicPickerEl, bookReaderEl },
      }),
    );

    assert.ok(comicPickerEl.innerHTML.includes('data-comic='));
    assert.ok(root.innerHTML.length > 0);
    bookReaderEl.disconnectedCallback();
  });
});
