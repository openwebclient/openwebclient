import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcPersonaLens } from '../SbcPersonaLens.ts';
import { mountComponent } from '#test-harness';

describe('SbcPersonaLens', () => {
  it('switches stakeholder role tabs and emits sbc-persona-change', () => {
    const { el, root, dispatched } = mountComponent(SbcPersonaLens, {
      attrs: { expanded: '' },
      props: {
        entries: [
          {
            id: 'staff',
            label: 'Staff Eng',
            headline: 'Zero-leak lifecycle',
            summary: 'Deterministic teardown.',
            metrics: [{ label: 'LOC', value: '<= 150' }],
            highlights: ['Strict TS'],
          },
          {
            id: 'sec',
            label: 'Security',
            headline: 'Escaped templates',
            summary: 'XSS safe.',
            metrics: [{ label: 'Escape', value: '100%' }],
            highlights: ['Allowlisted tags'],
          },
        ],
      },
    });

    assert.equal(el.getActiveRole(), 'staff');
    assert.ok(root.innerHTML.includes('Zero-leak lifecycle'));

    root.querySelector('button[data-role-tab="sec"]')?.click();
    assert.equal(el.getActiveRole(), 'sec');
    assert.equal(dispatched[0]?.type, 'sbc-persona-change');
    assert.equal(dispatched[0]?.detail['roleId'], 'sec');
  });
});
