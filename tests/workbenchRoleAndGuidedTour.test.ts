import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { COMPONENT_REGISTRY, SbcGlossaryTerm, SbcGuidedTour, SbcPersonaLens, SbcThemeToggle, auditGlossaryBindings, bindGlossaryTooltips, registerGlossaryDictionary } from '../dist-lib/index.js';
import { GUIDED_TOUR_STEPS, GUIDED_TOUR_STORAGE_KEY, mountGuidedTourBar, type GuidedTourStepId, type GuidedTourStorageLike } from '../workbench/guidedTourBar.ts';
import { ROLE_PERSPECTIVES, mountRolePerspectiveSwitcher, type RolePerspectiveId } from '../workbench/rolePerspectivePanel.ts';
import { WORKBENCH_GLOSSARY } from '../workbench/workbenchGlossary.ts';
import { mountComponent } from './helpers/domTestHarness.ts';

function createMemoryStorage(): GuidedTourStorageLike & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); }, removeItem: (k) => { map.delete(k); } };
}

describe('Canonical <sbc-persona-lens> & Workbench 6-Role Switcher (RFC-005 §4.3)', () => {
  it('should render all 6 stakeholder role tabs, emit sbc-persona-change, and handle null hosts', () => {
    const mounted = mountComponent(SbcPersonaLens);
    const history: RolePerspectiveId[] = [];
    const ctrl = mountRolePerspectiveSwitcher(mounted.el, { onSelectRole: (id) => history.push(id) });

    assert.equal(ROLE_PERSPECTIVES.length, 6);
    assert.equal(ctrl.getActiveRole(), 'designer');
    assert.equal(mounted.root.querySelectorAll('button[data-role-tab]').length, 6);

    mounted.root.querySelector('button[data-role-tab="staff"]')?.click();
    assert.equal(ctrl.getActiveRole(), 'staff');
    assert.ok(mounted.dispatched.some((e) => e.type === 'sbc-persona-change' && e.detail.roleId === 'staff'));

    mounted.root.querySelector('button[data-role-tab="researcher"]')?.click();
    assert.deepEqual(history, ['staff', 'researcher']);
    mounted.el.disconnectedCallback();

    const nullCtrl = mountRolePerspectiveSwitcher(null);
    assert.equal(nullCtrl.selectRole('cto'), true);
    assert.equal(nullCtrl.selectRole('cto'), false);
    assert.equal(nullCtrl.getActiveRole(), 'cto');
  });
});

describe('Canonical Dedicated-Slot <sbc-guided-tour> & <sbc-theme-toggle> (RFC-005 §4.3)', () => {
  it('should render static/flow block (no fixed/absolute), track 0/3 -> 3/3, and collapse on dismiss', () => {
    const tourMounted = mountComponent(SbcGuidedTour);
    const roleMounted = mountComponent(SbcPersonaLens);
    const storage = createMemoryStorage();
    const clicks: GuidedTourStepId[] = [];
    let dismissedCount = 0;

    const tour = mountGuidedTourBar(tourMounted.el, { storage, onStepAction: (id) => clicks.push(id), onDismiss: () => { dismissedCount += 1; } });
    mountRolePerspectiveSwitcher(roleMounted.el, { onSelectRole: () => { tour.completeStep('role'); } });

    assert.match(tourMounted.root.innerHTML, /:host\{display:block;position:relative/);
    assert.doesNotMatch(tourMounted.root.innerHTML, /position:\s*(fixed|absolute)/);
    assert.equal(GUIDED_TOUR_STEPS.length, 3);

    tourMounted.root.querySelector('button[data-tour-action="player"]')?.click();
    assert.deepEqual(clicks, ['player']);
    assert.equal(tour.completeStep('player'), true);
    assert.equal(tour.completeStep('layout'), true);
    roleMounted.root.querySelector('button[data-role-tab="researcher"]')?.click();
    assert.equal(tour.getState().allDone, true);

    tourMounted.root.querySelector('button[data-tour-action="dismiss"]')?.click();
    assert.equal(tourMounted.el.hidden, true);
    assert.equal(storage.map.get(GUIDED_TOUR_STORAGE_KEY), '1');
    assert.equal(dismissedCount, 1);

    tour.reopen();
    assert.equal(tourMounted.el.hidden, false);
    tourMounted.el.disconnectedCallback();
    roleMounted.el.disconnectedCallback();
  });

  it('should toggle dark/light state on <sbc-theme-toggle> with aria-pressed and emit sbc-theme-change', () => {
    const mounted = mountComponent(SbcThemeToggle, { attrs: { mode: 'dark' } });
    const btn = mounted.root.querySelector('button[data-action="toggle-theme"]');
    assert.equal(btn?.getAttribute('aria-pressed'), 'false');

    btn?.click();
    assert.equal(mounted.el.mode, 'light');
    assert.equal(mounted.root.querySelector('button[data-action="toggle-theme"]')?.getAttribute('aria-pressed'), 'true');
    assert.ok(mounted.dispatched.some((e) => e.type === 'sbc-theme-change' && e.detail.mode === 'light'));
    mounted.el.disconnectedCallback();
  });
});

describe('Single-Source Glossary Tooltips <sbc-glossary-term> & auditGlossaryBindings (RFC-005 §4.2)', () => {
  it('should resolve normalized keys, open on hover/focus/click, dismiss on Escape, and audit 0 empty tooltips', () => {
    registerGlossaryDictionary(WORKBENCH_GLOSSARY);
    const mounted = mountComponent(SbcGlossaryTerm, { attrs: { term: 'EME / CDM' } });
    const trigger = mounted.root.querySelector('[data-glossary-trigger]');
    assert.ok(trigger);
    assert.equal(trigger.getAttribute('aria-describedby'), 'tip');
    assert.match(mounted.root.innerHTML, /Encrypted Media Extensions/);

    trigger.dispatchEvent({ type: 'mouseenter' });
    assert.equal(mounted.el.open, true);
    trigger.dispatchEvent({ type: 'mouseleave' });
    assert.equal(mounted.el.open, false);

    trigger.dispatchEvent({ type: 'focus' });
    trigger.dispatchEvent({ type: 'keydown', key: 'Escape' });
    assert.equal(mounted.el.open, false);

    trigger.click();
    assert.equal(mounted.el.open, true);

    const mockRoot = { querySelectorAll: () => Object.values(WORKBENCH_GLOSSARY).map((e) => ({ getAttribute: (n: string) => (n === 'term' ? e.term : null), textContent: e.term })) };
    assert.equal(bindGlossaryTooltips(mockRoot, WORKBENCH_GLOSSARY), Object.keys(WORKBENCH_GLOSSARY).length);
    assert.equal(auditGlossaryBindings(mockRoot, WORKBENCH_GLOSSARY).passed, true);

    const brokenRoot = { querySelectorAll: () => [{ getAttribute: (n: string) => (n === 'term' ? 'UNKNOWN' : null), textContent: 'UNKNOWN' }] };
    assert.equal(auditGlossaryBindings(brokenRoot, WORKBENCH_GLOSSARY).issues[0]?.reason, 'missing');

    assert.equal(COMPONENT_REGISTRY['sbc-glossary-term'], SbcGlossaryTerm);
    assert.equal(COMPONENT_REGISTRY['sbc-guided-tour'], SbcGuidedTour);
    assert.equal(COMPONENT_REGISTRY['sbc-theme-toggle'], SbcThemeToggle);
    assert.equal(COMPONENT_REGISTRY['sbc-persona-lens'], SbcPersonaLens);
    mounted.el.disconnectedCallback();
  });
});
