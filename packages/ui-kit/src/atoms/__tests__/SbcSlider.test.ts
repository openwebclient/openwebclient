import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSlider } from '../SbcSlider.ts';

interface FakeNode {
  textContent: string;
  value: string;
  attrs: Map<string, string>;
  listeners: Map<string, Array<(e?: unknown) => void>>;
  getAttribute(k: string): string | null;
  setAttribute(k: string, v: string): void;
  removeAttribute(k: string): void;
  addEventListener(type: string, fn: (e?: unknown) => void): void;
  dispatch(type: string): void;
}

function createFakeNode(): FakeNode {
  const attrs = new Map<string, string>();
  const listeners = new Map<string, Array<(e?: unknown) => void>>();
  return {
    textContent: '',
    value: '',
    attrs,
    listeners,
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => { attrs.set(k, v); },
    removeAttribute: (k) => { attrs.delete(k); },
    addEventListener: (type, fn) => {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    dispatch: (type) => {
      for (const fn of listeners.get(type) ?? []) fn({ type });
    },
  };
}

describe('SbcSlider', () => {
  it('mounts in-place once, preserves zero values, and emits input + change events', () => {
    const slider = new SbcSlider();
    const headNode = createFakeNode();
    const labelNode = createFakeNode();
    const readoutNode = createFakeNode();
    const inputNode = createFakeNode();
    const nodes: Record<string, FakeNode> = {
      '[data-bind="head"]': headNode,
      '[data-bind="label"]': labelNode,
      '[data-bind="readout"]': readoutNode,
      'input[data-bind="input"]': inputNode,
    };

    let htmlWrites = 0;
    let html = '';
    const emitted: Array<{ type?: string; detail?: { value?: number } }> = [];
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

    Object.assign(slider, {
      shadowRoot: shadow,
      attachShadow: () => shadow,
      dispatchEvent: (ev: { type?: string; detail?: { value?: number } }) => { emitted.push(ev); return true; },
    });

    slider.min = 0;
    slider.max = 65535;
    slider.step = 500;
    slider.label = 'Window Level';
    slider.value = 0;

    assert.equal(htmlWrites, 1, '<sbc-slider> must mount Shadow DOM strictly once');
    assert.equal(slider.value, 0, '<sbc-slider> must preserve 0 without falsy fallback snapping');
    assert.equal(readoutNode.textContent, '0');
    assert.equal(inputNode.value, '0');

    inputNode.value = '0';
    inputNode.dispatch('input');
    inputNode.value = '26000';
    inputNode.dispatch('change');

    assert.equal(emitted.length, 2);
    assert.equal(emitted[0]?.type, 'sbc-slider-input');
    assert.equal(emitted[0]?.detail?.value, 0);
    assert.equal(emitted[1]?.type, 'sbc-slider-change');
    assert.equal(emitted[1]?.detail?.value, 26000);
    assert.equal(htmlWrites, 1, 'Slider interaction must never wipe Shadow DOM');
  });
});
