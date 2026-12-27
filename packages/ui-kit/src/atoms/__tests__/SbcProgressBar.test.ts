import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeProgressPercent, SbcProgressBar } from '../SbcProgressBar.ts';
import { mountComponent } from '#test-harness';

describe('SbcProgressBar', () => {
  it('clamps computeProgressPercent and renders progress fill width', () => {
    assert.equal(computeProgressPercent(25, 100), 25);
    assert.equal(computeProgressPercent(150, 100), 100);
    assert.equal(computeProgressPercent(10, 0), 0);

    const progress = mountComponent(SbcProgressBar, {
      attrs: { value: '45', max: '100', label: 'Watch progress' },
    });
    assert.ok(progress.root.innerHTML.includes('width: 45%'));
  });
});
