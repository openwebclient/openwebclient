import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcPaywallPlans } from '../SbcPaywallPlans.ts';
import { mountComponent } from '#test-harness';

describe('SbcPaywallPlans', () => {
  it('renders tiers with QR SVG and emits sbc-plan-select', () => {
    const { root, dispatched } = mountComponent(SbcPaywallPlans);
    assert.match(root.innerHTML, /<svg /);
    root.querySelector('button[data-plan="premium"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-plan-select', detail: { planId: 'premium' } });
  });
});
