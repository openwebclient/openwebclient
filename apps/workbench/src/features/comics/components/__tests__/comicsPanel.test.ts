import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBookReader } from '#src/index.js';
import { asDomDouble, mountComponent } from '#test-harness';
import { renderComicsPanel } from '../comicsPanel.ts';

describe('workbench/features/comics/comicsPanel', () => {
  it('renders comic picker pills and populates <sbc-book-reader>', () => {
    const { el: reader, root: readerRoot } = mountComponent(SbcBookReader);
    const pickerEl = asDomDouble<HTMLElement>({ innerHTML: '' });
    renderComicsPanel(pickerEl, reader, '');
    assert.ok(pickerEl.innerHTML.includes('data-comic='));
    assert.ok(readerRoot.innerHTML.length > 0);
    reader.disconnectedCallback();
  });
});
