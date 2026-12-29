import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble } from '#test-harness';
import { renderComicsPanel } from '../comicsPanel.ts';

describe('workbench/features/comics/comicsPanel', () => {
  it('renders comic series catalog cards with covers, LTR/RTL badges, and chapter CTAs', () => {
    const pickerEl = asDomDouble<HTMLElement>({ innerHTML: '' });
    renderComicsPanel(pickerEl, null, 'comic-series-pepper-carrot');
    assert.ok(pickerEl.innerHTML.includes('comic-series-card'));
    assert.ok(pickerEl.innerHTML.includes('data-nav-path="/details/comic-series-pepper-carrot"'));
    assert.ok(pickerEl.innerHTML.includes('data-nav-path="/reader/comic-pepper-carrot-ep01"'));
    assert.ok(pickerEl.innerHTML.includes('RTL'));
    assert.ok(pickerEl.innerHTML.includes('LTR'));
  });
});
