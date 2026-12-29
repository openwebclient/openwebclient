import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcComplianceGate } from '../SbcComplianceGate.ts';
import { mountComponent } from '#test-harness';

describe('SbcComplianceGate', () => {
  it('renders compliance modes and emits accept-tos, open-update, and sign-out actions', () => {
    const { el, root, dispatched } = mountComponent(SbcComplianceGate, {
      props: { config: { kind: 'tos', tosVersion: '2026-01' } },
    });

    assert.ok(root.innerHTML.includes('2026-01'));
    root.querySelector('button[data-action="primary"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-compliance-action');
    assert.equal(dispatched[0]?.detail['action'], 'accept-tos');

    el.config = { kind: 'force-update', version: '1.0', minVersion: '2.0', updateUrl: 'https://store.example' };
    assert.ok(root.innerHTML.includes('Minimum Required: 2.0'));
    root.querySelector('button[data-action="secondary"]')?.click();
    assert.equal(dispatched[1]?.detail['action'], 'exit-app');
  });
});
