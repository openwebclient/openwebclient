import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcAuditTracePanel } from '../SbcAuditTracePanel.ts';
import { mountComponent } from '#test-harness';

describe('SbcAuditTracePanel', () => {
  it('renders empty guidance, ALLOW/DENY entries, and Clear Trace action', () => {
    const panel = mountComponent(SbcAuditTracePanel, {
      attrs: { heading: 'IAM Trace' },
    });
    assert.ok(panel.root.innerHTML.includes('Trigger any action'));

    panel.el.entries = [
      {
        allowed: false,
        statusLabel: 'DENY 403 · IAM_LEADING_KEYS_DENY',
        caller: 'Westside Coordinator',
        operation: 'GetItem(TENANT#hospital-north)',
        enforcementLayer: 'AWS IAM LeadingKeys',
        evaluatedRule: 'PK not in allowed keys',
        plainExplanation: 'Blocked before application code.',
      },
    ];
    assert.ok(panel.root.innerHTML.includes('IAM_LEADING_KEYS_DENY'));
    assert.ok(panel.root.innerHTML.includes('Westside Coordinator'));

    panel.root.querySelector('button[data-action="clear"]')?.click();
    assert.equal(panel.dispatched[0]?.type, 'sbc-audit-clear');
    assert.equal(panel.el.entries.length, 0);
  });
});
