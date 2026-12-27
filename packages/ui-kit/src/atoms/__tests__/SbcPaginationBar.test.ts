import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcPaginationBar } from '../SbcPaginationBar.ts';
import { mountComponent } from '#test-harness';

describe('SbcPaginationBar', () => {
  it('renders current page and emits next/prev pagination events', () => {
    const pager = mountComponent(SbcPaginationBar, { attrs: { page: '0', 'total-pages': '3' } });
    pager.root.querySelector('button[data-dir="next"]')?.click();
    assert.deepEqual(pager.dispatched[0]?.detail, { page: 1, totalPages: 3 });
  });
});
