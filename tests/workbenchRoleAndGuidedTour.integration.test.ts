import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COMPONENT_REGISTRY, SbcGlossaryPanel, SbcGlossaryTerm, SbcGuidedTour, SbcPersonaLens, SbcThemeToggle,
  annotateGlossaryContent, auditGlossaryBindings, bindGlossaryTooltips, registerGlossaryDictionary,
  type GlossaryDictionary,
} from '../dist-lib/index.js';
import { GUIDED_TOUR_STEPS, GUIDED_TOUR_STORAGE_KEY, mountGuidedTourBar, type GuidedTourStepId, type GuidedTourStorageLike } from '../apps/workbench/src/app/guidedTourBar.ts';
import { ROLE_PERSPECTIVES, mountRolePerspectiveSwitcher, type RolePerspectiveId } from '../apps/workbench/src/app/rolePerspectivePanel.ts';
import { WORKBENCH_GLOSSARY } from '../apps/workbench/src/shared/data/workbenchGlossary.ts';
import { mountComponent } from './helpers/domTestHarness.ts';

function createMemoryStorage(): GuidedTourStorageLike & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); }, removeItem: (k) => { map.delete(k); } };
}

interface MiniNode {
  nodeType: number;
  tagName?: string;
  textContent: string | null;
  attrs?: Map<string, string>;
  childNodes: MiniNode[];
  parentNode: MiniNode | null;
  ownerDocument?: MiniDoc;
  dictionary?: GlossaryDictionary | null;
  getAttribute(name: string): string | null;
  setAttribute(name: string, val: string): void;
  insertBefore(node: MiniNode, ref: MiniNode | null): MiniNode;
  removeChild(node: MiniNode): MiniNode;
  querySelectorAll(sel: string): MiniNode[];
}

interface MiniDoc {
  createTextNode(text: string): MiniNode;
  createElement(tag: string): MiniNode;
}

function createMiniDom(): { doc: MiniDoc; makeEl: (tag: string, attrs?: Record<string, string>, children?: Array<MiniNode | string>) => MiniNode } {
  const noop = (): null => null;
  const makeText = (text: string): MiniNode => ({
    nodeType: 3, textContent: text, childNodes: [], parentNode: null,
    getAttribute: noop, setAttribute: () => {}, insertBefore: (n) => n, removeChild: (n) => n, querySelectorAll: () => [],
  });
  const makeEl = (tag: string, attrs: Record<string, string> = {}, children: Array<MiniNode | string> = []): MiniNode => {
    const attrMap = new Map(Object.entries(attrs));
    const el: MiniNode = {
      nodeType: 1, tagName: tag.toUpperCase(), textContent: null, attrs: attrMap, childNodes: [], parentNode: null, ownerDocument: doc,
      getAttribute: (n) => attrMap.get(n) ?? null,
      setAttribute: (n, v) => { attrMap.set(n, v); },
      insertBefore(node, ref) {
        node.parentNode = el;
        const idx = ref ? el.childNodes.indexOf(ref) : -1;
        if (idx >= 0) el.childNodes.splice(idx, 0, node);
        else el.childNodes.push(node);
        return node;
      },
      removeChild(node) {
        const idx = el.childNodes.indexOf(node);
        if (idx >= 0) el.childNodes.splice(idx, 1);
        node.parentNode = null;
        return node;
      },
      querySelectorAll(sel) {
        const tags = sel.split(',').map((s) => s.trim().toUpperCase());
        const out: MiniNode[] = [];
        const walk = (n: MiniNode): void => {
          for (const c of n.childNodes) {
            if (c.nodeType === 1 && c.tagName && tags.includes(c.tagName)) out.push(c);
            walk(c);
          }
        };
        walk(el);
        return out;
      },
    };
    for (const c of children) el.insertBefore!(typeof c === 'string' ? makeText(c) : c, null);
    return el;
  };
  const doc: MiniDoc = { createTextNode: makeText, createElement: (t) => makeEl(t) };
  return { doc, makeEl };
}

describe('Canonical Expandable <sbc-persona-lens> & 6-Role Switcher (RFC-005 §4.3)', () => {
  it('should render collapsed by default, emit sbc-persona-toggle & sbc-persona-change, and handle null hosts', () => {
    const mounted = mountComponent(SbcPersonaLens);
    const history: RolePerspectiveId[] = [];
    const ctrl = mountRolePerspectiveSwitcher(mounted.el, { onSelectRole: (id) => history.push(id) });

    assert.equal(ROLE_PERSPECTIVES.length, 6);
    assert.equal(mounted.el.expanded, false);
    assert.match(mounted.root.innerHTML, /Click to Expand/);
    assert.match(mounted.root.innerHTML, /<details class="card" data-glossary-skip="true">/);
    assert.equal(ctrl.getActiveRole(), 'designer');
    assert.equal(mounted.root.querySelectorAll('button[data-role-tab]').length, 6);

    const details = mounted.root.querySelector('details');
    assert.ok(details);
    Reflect.set(details, 'open', true);
    details.dispatchEvent({ type: 'toggle' });
    assert.equal(mounted.el.expanded, true);
    assert.ok(mounted.dispatched.some((e) => e.type === 'sbc-persona-toggle' && e.detail['expanded'] === true));

    mounted.root.querySelector('button[data-role-tab="staff"]')?.click();
    assert.equal(ctrl.getActiveRole(), 'staff');
    assert.ok(mounted.dispatched.some((e) => e.type === 'sbc-persona-change' && e.detail['roleId'] === 'staff'));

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
    assert.ok(mounted.dispatched.some((e) => e.type === 'sbc-theme-change' && e.detail['mode'] === 'light'));
    mounted.el.disconnectedCallback();
  });
});

describe('Anti-Jitter <sbc-glossary-term>, <sbc-glossary-panel> & Auto-Annotation (RFC-005 §4.2)', () => {
  it('should enforce 220ms open / 140ms close hover-intent hysteresis and zero hover outline shift', async () => {
    registerGlossaryDictionary(WORKBENCH_GLOSSARY);
    const mounted = mountComponent(SbcGlossaryTerm, { attrs: { term: 'EME' } });
    const trigger = mounted.root.querySelector('[data-glossary-trigger]');
    assert.ok(trigger);
    assert.equal(trigger.getAttribute('aria-describedby'), 'tip');
    assert.match(mounted.root.innerHTML, /Encrypted Media Extensions/);
    assert.match(mounted.root.innerHTML, /\.tip\{[^}]*pointer-events:none/);
    assert.doesNotMatch(mounted.root.innerHTML, /\.term:hover\{[^}]*outline:/);
    assert.doesNotMatch(mounted.root.innerHTML, /\.term\{[^}]*font-weight:600/);

    // Sub-threshold pass-through (< 220ms) must NOT open
    trigger.dispatchEvent({ type: 'mouseenter' });
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(mounted.el.open, false);
    trigger.dispatchEvent({ type: 'mouseleave' });
    await new Promise((r) => setTimeout(r, 180));
    assert.equal(mounted.el.open, false);

    // Sustained hover (>= 220ms) opens; mouseleave closes after 140ms
    trigger.dispatchEvent({ type: 'mouseenter' });
    await new Promise((r) => setTimeout(r, 250));
    assert.equal(mounted.el.open, true);
    trigger.dispatchEvent({ type: 'mouseleave' });
    assert.equal(mounted.el.open, true);
    await new Promise((r) => setTimeout(r, 180));
    assert.equal(mounted.el.open, false);

    // Focus opens immediately; Escape closes; click pins immediately
    trigger.dispatchEvent({ type: 'focus' });
    assert.equal(mounted.el.open, true);
    trigger.dispatchEvent({ type: 'keydown', key: 'Escape' });
    assert.equal(mounted.el.open, false);
    trigger.click();
    assert.equal(mounted.el.open, true);

    mounted.el.disconnectedCallback();
  });

  it('should render collapsed-by-default <sbc-glossary-panel> and register in COMPONENT_REGISTRY', () => {
    registerGlossaryDictionary(WORKBENCH_GLOSSARY);
    const panel = mountComponent(SbcGlossaryPanel);
    assert.equal(panel.el.expanded, false);
    assert.match(panel.root.innerHTML, /Click to Expand/);
    assert.match(panel.root.innerHTML, /Plain-Language Technical Glossary/);
    assert.match(panel.root.innerHTML, /Encrypted Media Extensions/);

    const details = panel.root.querySelector('details');
    assert.ok(details);
    Reflect.set(details, 'open', true);
    details.dispatchEvent({ type: 'toggle' });
    assert.equal(panel.el.expanded, true);
    assert.ok(panel.dispatched.some((e) => e.type === 'sbc-glossary-panel-toggle' && e.detail['expanded'] === true));

    assert.equal(COMPONENT_REGISTRY['sbc-glossary-panel'], SbcGlossaryPanel);
    assert.equal(COMPONENT_REGISTRY['sbc-glossary-term'], SbcGlossaryTerm);
    assert.equal(COMPONENT_REGISTRY['sbc-guided-tour'], SbcGuidedTour);
    assert.equal(COMPONENT_REGISTRY['sbc-theme-toggle'], SbcThemeToggle);
    assert.equal(COMPONENT_REGISTRY['sbc-persona-lens'], SbcPersonaLens);
    panel.el.disconnectedCallback();
  });

  it('should auto-annotate prose idempotently while skipping code, links, buttons, headings, and glossary panel', () => {
    const { makeEl } = createMiniDom();
    const container = makeEl('main', {}, [
      makeEl('h1', {}, ['LRUD and HLS Heading']),
      makeEl('p', {}, ['Supports LRUD navigation, EME playback, and shadow dom isolation with WebVTT.']),
      makeEl('code', {}, ['MSE and DASH inside code']),
      makeEl('a', { href: '#' }, ['ABAC link']),
      makeEl('button', {}, ['SDUI button']),
      makeEl('sbc-glossary-panel', {}, ['LRUD inside panel']),
    ]);

    const wrapped = annotateGlossaryContent(container, WORKBENCH_GLOSSARY);
    assert.equal(wrapped, 4);
    assert.equal(annotateGlossaryContent(container, WORKBENCH_GLOSSARY), 0);

    const bound = bindGlossaryTooltips(container, WORKBENCH_GLOSSARY);
    assert.equal(bound, 4);
    assert.equal(auditGlossaryBindings(container, WORKBENCH_GLOSSARY).passed, true);

    const brokenRoot = { querySelectorAll: () => [{ getAttribute: (n: string) => (n === 'term' ? 'UNKNOWN' : null), textContent: 'UNKNOWN' }] };
    assert.equal(auditGlossaryBindings(brokenRoot, WORKBENCH_GLOSSARY).issues[0]?.reason, 'missing');
  });
});
