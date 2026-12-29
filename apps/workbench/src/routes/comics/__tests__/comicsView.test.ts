import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble } from '#test-harness';
import { renderComicsView } from '../comicsView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/comicsView', () => {
  it('renders comic series cards on /comics with details and reader deep-links', () => {
    const comicPickerEl = asDomDouble<HTMLElement>({ innerHTML: '' });

    renderComicsView(
      createViewTestContext({
        route: '/comics',
        els: { comicPickerEl },
      }),
    );

    assert.ok(comicPickerEl.innerHTML.includes('data-comic='));
    assert.ok(comicPickerEl.innerHTML.includes('data-nav-path="/details/'));
    assert.ok(comicPickerEl.innerHTML.includes('data-nav-path="/reader/'));
  });
});
