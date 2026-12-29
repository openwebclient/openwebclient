import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyConstructableStyle, PatchableElement } from '../patchableElement.ts';

interface FakeNode {
  textContent: string;
  value: string;
  attrs: Map<string, string>;
  classes: Set<string>;
  classList: { toggle(name: string, force?: boolean): boolean };
  getAttribute(k: string): string | null;
  setAttribute(k: string, v: string): void;
  removeAttribute(k: string): void;
}

function createFakeNode(): FakeNode {
  const attrs = new Map<string, string>();
  const classes = new Set<string>();
  return {
    textContent: '',
    value: '',
    attrs,
    classes,
    classList: {
      toggle(name: string, force?: boolean): boolean {
        const next = force ?? !classes.has(name);
        if (next) classes.add(name);
        else classes.delete(name);
        return next;
      },
    },
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => { attrs.set(k, v); },
    removeAttribute: (k) => { attrs.delete(k); },
  };
}

class DemoPatchable extends PatchableElement {
  updateTitle(title: string, inputVal: string): void {
    this.mountOnce(':host{display:block}', '<div data-bind="t"></div><input data-bind="in" />');
    this.patchText('[data-bind="t"]', title);
    this.patchInputValue('[data-bind="in"]', inputVal);
    this.patchAttr('[data-bind="t"]', 'data-live', 'true');
    this.patchClass('[data-bind="t"]', 'active', true);
  }
}

describe('PatchableElement', () => {
  it('mounts strictly once and guards active inputs from value clobbering', () => {
    const el = new DemoPatchable();
    const titleNode = createFakeNode();
    const inputNode = createFakeNode();
    const nodes: Record<string, FakeNode> = { '[data-bind="t"]': titleNode, '[data-bind="in"]': inputNode };
    let htmlWrites = 0;
    let html = '';

    const shadow: Record<string, unknown> = {
      childNodes: [] as unknown[],
      activeElement: null as unknown,
      adoptedStyleSheets: [] as unknown[],
      get innerHTML() { return html; },
      set innerHTML(v: string) { html = v; htmlWrites += 1; shadow['childNodes'] = v ? [{}] : []; },
      querySelector: (sel: string) => nodes[sel] ?? null,
      querySelectorAll: () => [],
      prepend: () => {},
    };

    Object.assign(el, { shadowRoot: shadow, attachShadow: () => shadow });

    el.updateTitle('First', '10');
    assert.equal(htmlWrites, 1);
    assert.equal(titleNode.textContent, 'First');
    assert.equal(inputNode.value, '10');
    assert.equal(titleNode.getAttribute('data-live'), 'true');
    assert.equal(titleNode.classes.has('active'), true);

    shadow['activeElement'] = inputNode;
    el.updateTitle('Second', '99');
    assert.equal(htmlWrites, 1, 'PatchableElement must not rewrite innerHTML on subsequent updates');
    assert.equal(titleNode.textContent, 'Second');
    assert.equal(inputNode.value, '10', 'Active input must not be clobbered mid-interaction');

    shadow['activeElement'] = null;
    el.updateTitle('Third', '42');
    assert.equal(inputNode.value, '42');
  });

  it('delegates applyConstructableStyle to adoptSharedStyles with real CSSStyleSheet instances (no plain wrapper)', () => {
    class MockCSSStyleSheet {
      cssText = '';
      replaceSync(text: string): void {
        this.cssText = text;
      }
    }

    const prevCtor: unknown = Reflect.get(globalThis, 'CSSStyleSheet');
    Reflect.set(globalThis, 'CSSStyleSheet', MockCSSStyleSheet);
    try {
      const shadow: Record<string, unknown> = {
        adoptedStyleSheets: [] as unknown[],
      };
      applyConstructableStyle(
        Object.setPrototypeOf(shadow, null),
        ':host{display:inline-flex}',
      );
      const adopted = shadow['adoptedStyleSheets'] as unknown[];
      assert.equal(adopted.length, 1);
      assert.equal(adopted[0] instanceof MockCSSStyleSheet, true);
    } finally {
      Reflect.set(globalThis, 'CSSStyleSheet', prevCtor);
    }
  });
});
