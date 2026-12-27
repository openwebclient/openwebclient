import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcEmptyState } from '../SbcEmptyState.ts';
import { mountComponent } from '#test-harness';

describe('SbcEmptyState', () => {
  it('renders empty state copy and emits sbc-empty-action on CTA click', () => {
    const empty = mountComponent(SbcEmptyState, {
      attrs: { title: 'No Downloads', 'action-label': 'Browse' },
    });
    assert.ok(empty.root.innerHTML.includes('No Downloads'));
    assert.ok(empty.root.innerHTML.includes('Browse'));
    empty.root.querySelector('button[data-action="cta"]')?.click();
    assert.equal(empty.dispatched[0]?.type, 'sbc-empty-action');
  });
});
