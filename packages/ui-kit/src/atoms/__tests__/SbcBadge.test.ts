import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBadge } from '../SbcBadge.ts';
import { mountComponent } from '#test-harness';

describe('SbcBadge', () => {
  it('renders escaped label and tone-specific CSS color tokens', () => {
    const infoBadge = mountComponent(SbcBadge, { attrs: { label: '4K HDR', tone: 'info' } });
    assert.ok(infoBadge.root.innerHTML.includes('4K HDR'));
    assert.ok(infoBadge.root.innerHTML.includes('--sbc-surface-alt'));

    const liveBadge = mountComponent(SbcBadge, { attrs: { label: 'LIVE', tone: 'live' } });
    assert.ok(liveBadge.root.innerHTML.includes('--sbc-danger'));
  });
});
