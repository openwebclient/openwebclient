import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcColdStartBanner } from '../SbcColdStartBanner.ts';
import { mountComponent } from '#test-harness';

describe('SbcColdStartBanner', () => {
  it('renders steps, glossary chips, 1-click proof event, and collapse toggle', () => {
    const banner = mountComponent(SbcColdStartBanner, {
      attrs: { heading: '30-Second Proof', summary: 'Verify boundaries live.', 'cta-label': 'Run Proof' },
      props: {
        steps: [
          { id: 'overview', label: 'Inspect God-View', detail: 'See all tenants.' },
          { id: 'attack', label: 'Probe Boundary', detail: 'Verify HTTP 403.' },
        ],
        glossary: [{ term: 'ABAC', meaning: 'Attribute-based access control locked by IAM.' }],
      },
    });

    assert.ok(banner.root.innerHTML.includes('Inspect God-View'));
    assert.ok(banner.root.innerHTML.includes('ABAC'));

    banner.root.querySelector('button[data-action="run-proof"]')?.click();
    assert.equal(banner.dispatched[0]?.type, 'sbc-cold-start-run');

    banner.root.querySelector('button[data-step-id="attack"]')?.click();
    assert.equal(banner.dispatched[1]?.type, 'sbc-cold-start-step');
    assert.equal(banner.dispatched[1]?.detail['stepId'], 'attack');

    banner.root.querySelector('button[data-action="toggle"]')?.click();
    assert.equal(banner.el.collapsed, true);
    assert.equal(banner.root.innerHTML.includes('Inspect God-View'), false);
  });
});
