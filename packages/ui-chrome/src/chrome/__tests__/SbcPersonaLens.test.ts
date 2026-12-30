import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcPersonaLens } from '../SbcPersonaLens.ts';
import { mountComponent } from '#test-harness';

const SAMPLE_ENTRIES = [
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
];

describe('SbcPersonaLens', () => {
  it('switches stakeholder role tabs and emits sbc-persona-change', () => {
    const { el, root, dispatched } = mountComponent(SbcPersonaLens, {
      attrs: { expanded: '' },
      props: { entries: SAMPLE_ENTRIES },
    });

    assert.equal(el.getActiveRole(), 'staff');
    assert.ok(root.innerHTML.includes('Zero-leak lifecycle'));
    assert.match(root.innerHTML, /prefers-reduced-motion:reduce/);

    root.querySelector('button[data-role-tab="sec"]')?.click();
    assert.equal(el.getActiveRole(), 'sec');
    assert.equal(dispatched[0]?.type, 'sbc-persona-change');
    assert.equal(dispatched[0]?.detail['roleId'], 'sec');
  });

  it('patches Shadow DOM nodes in-place and preserves activeElement focus across toggles and role changes', () => {
    const { el, root } = mountComponent(SbcPersonaLens, {
      props: { entries: SAMPLE_ENTRIES },
    });

    const details = root.querySelector('details');
    const rolePill = root.querySelector('.role-pill');
    const preview = root.querySelector('.preview');
    const chip = root.querySelector('[data-lens-chip]');
    const title = root.querySelector('.title');
    const summary = root.querySelector('.summary');
    const staffTab = root.querySelector('button[data-role-tab="staff"]');
    const secTab = root.querySelector('button[data-role-tab="sec"]');

    assert.ok(details && rolePill && preview && chip && title && summary && staffTab && secTab);
    assert.equal(chip.textContent, 'Click to Expand');
    assert.equal(staffTab.getAttribute('aria-pressed'), 'true');
    assert.equal(secTab.getAttribute('aria-pressed'), 'false');

    // Simulate keyboard focus on the second tab inside ShadowRoot
    Reflect.set(root, 'activeElement', secTab);

    el.expanded = true;
    assert.equal(root.querySelector('details'), details);
    assert.equal(root.querySelector('[data-lens-chip]'), chip);
    assert.equal(chip.textContent, 'Click to Collapse');
    assert.equal(details.hasAttribute('open'), true);
    assert.equal(Reflect.get(root, 'activeElement'), secTab);

    el.selectRole('sec');
    assert.equal(root.querySelector('button[data-role-tab="sec"]'), secTab);
    assert.equal(root.querySelector('.role-pill'), rolePill);
    assert.equal(root.querySelector('.preview'), preview);
    assert.equal(root.querySelector('.title'), title);
    assert.equal(root.querySelector('.summary'), summary);
    assert.equal(Reflect.get(root, 'activeElement'), secTab);

    assert.equal(rolePill.textContent, 'Security');
    assert.equal(preview.textContent, 'Escaped templates');
    assert.equal(title.textContent, 'Escaped templates');
    assert.equal(summary.textContent, 'XSS safe.');
    assert.equal(staffTab.classList.contains('active'), false);
    assert.equal(staffTab.getAttribute('aria-pressed'), 'false');
    assert.equal(secTab.classList.contains('active'), true);
    assert.equal(secTab.getAttribute('aria-pressed'), 'true');
    assert.equal(secTab.getAttribute('aria-selected'), 'true');

    el.activeRole = 'staff';
    assert.equal(root.querySelector('button[data-role-tab="staff"]'), staffTab);
    assert.equal(rolePill.textContent, 'Staff Eng');
    assert.equal(Reflect.get(root, 'activeElement'), secTab);
  });
});
