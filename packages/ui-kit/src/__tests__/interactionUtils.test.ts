import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  bindRovingFocusRow,
  isEditableEventTarget,
  isNativeArrowControl,
  resolveEventOrigin,
  trapModalFocusKeyDown,
} from '../interactionUtils.ts';

describe('interactionUtils', () => {
  it('resolves Shadow DOM event origin and detects editable or arrow controls', () => {
    const input = { tagName: 'INPUT', type: 'text' };
    const range = { tagName: 'INPUT', type: 'range' };
    const select = { tagName: 'SELECT' };
    const btn = { tagName: 'BUTTON', type: 'button' };

    assert.equal(resolveEventOrigin({ composedPath: () => [input, btn] }), input);
    assert.equal(isEditableEventTarget({ target: input }), true);
    assert.equal(isEditableEventTarget({ target: btn }), false);
    assert.equal(isNativeArrowControl({ target: range }), true);
    assert.equal(isNativeArrowControl({ target: select }), true);
    assert.equal(isNativeArrowControl({ target: input }), false);
  });

  it('binds horizontal roving focus and traps modal focus cleanly', () => {
    const listeners = new Map<string, (e: Event) => void>();
    const focused: number[] = [];
    const items = [0, 1, 2].map((i) => ({
      tagName: 'BUTTON',
      style: { display: 'inline-flex' },
      focus: () => focused.push(i),
    }));

    const container = {
      addEventListener: (t: string, fn: (e: Event) => void) => listeners.set(t, fn),
      removeEventListener: (t: string) => listeners.delete(t),
      querySelectorAll: () => items,
    };

    const cHolder: object = { c: container };
    const cEl: HTMLElement = Reflect.get(cHolder, 'c');
    const cleanup = bindRovingFocusRow(cEl, 'button', { wrap: true });

    const evRight: object = { e: { key: 'ArrowRight', target: items[0], preventDefault() {}, stopPropagation() {} } };
    const evEnd: object = { e: { key: 'End', target: items[0], preventDefault() {}, stopPropagation() {} } };
    listeners.get('keydown')?.(Reflect.get(evRight, 'e'));
    listeners.get('keydown')?.(Reflect.get(evEnd, 'e'));
    assert.deepEqual(focused, [1, 2]);
    cleanup();
    assert.equal(listeners.size, 0);

    const modalFocused: number[] = [];
    const modalBtns = [0, 1].map((i) => ({ tagName: 'BUTTON', style: {}, focus: () => modalFocused.push(i) }));
    const mHolder: object = { m: { querySelectorAll: () => modalBtns } };
    const modal: ParentNode = Reflect.get(mHolder, 'm');
    const evTab: object = { e: { key: 'Tab', shiftKey: true, target: modalBtns[0], preventDefault() {}, stopPropagation() {} } };
    trapModalFocusKeyDown(modal, Reflect.get(evTab, 'e'));
    assert.deepEqual(modalFocused, [1]);
  });
});
