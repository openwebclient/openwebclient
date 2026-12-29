import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { handleBookReaderKeyDown, restoreBookReaderFocus } from '../bookReaderEvents.ts';
import type { BookReaderState } from '../bookReaderHelpers.ts';
import { asDomDouble, MockElement } from '#test-harness';

describe('bookReaderEvents', () => {
  it('handles stage page navigation, escape close, and focus restoration', () => {
    const dispatched: Array<{ type: string; detail?: unknown }> = [];
    const host = asDomDouble<EventTarget>({
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent(ev: { type: string; detail?: unknown }) {
        dispatched.push(ev);
        return true;
      },
    });

    const stage = new MockElement('div', { 'data-reader-stage': 'true' });
    let focusedCount = 0;
    Reflect.set(stage, 'focus', () => { focusedCount += 1; });
    const nextBtn = new MockElement('button', { 'data-action': 'next' });
    const prevBtn = new MockElement('button', { 'data-action': 'prev', disabled: 'true' });
    let nextFocused = 0;
    Reflect.set(nextBtn, 'focus', () => { nextFocused += 1; });

    const root = asDomDouble<ShadowRoot>({
      activeElement: stage,
      querySelector(sel: string) {
        if (sel === '[data-reader-stage="true"]') return stage;
        if (sel.includes('prev')) return prevBtn;
        if (sel.includes('next')) return nextBtn;
        return null;
      },
      querySelectorAll() {
        return [prevBtn, nextBtn];
      },
    });

    const state: BookReaderState = {
      title: 'Comic #1',
      format: 'cbz',
      readingDirection: 'ltr',
      readingMode: 'single',
      currentPage: 1,
      zoomPct: 100,
      pages: [{ index: 0 }, { index: 1 }, { index: 2 }],
    };

    const navCalls: Array<{ page: number; sel?: string }> = [];
    handleBookReaderKeyDown(
      host,
      root,
      asDomDouble<Event>({ key: 'ArrowRight', preventDefault() {}, stopPropagation() {} }),
      state,
      { navigate: (page, sel) => navCalls.push({ page, ...(sel !== undefined ? { sel } : {}) }), setZoom: () => {} },
    );
    assert.deepEqual(navCalls, [{ page: 2, sel: '[data-reader-stage="true"]' }]);

    // Outside-click LRUD: activeElement is null (user clicked outside comic image)
    const outsideRoot = asDomDouble<ShadowRoot>({
      activeElement: null,
      querySelector: () => null,
      querySelectorAll: () => [],
    });
    const outsideCalls: number[] = [];
    handleBookReaderKeyDown(
      host,
      outsideRoot,
      asDomDouble<Event>({ key: 'ArrowRight', preventDefault() {}, stopPropagation() {} }),
      state,
      { navigate: (page) => outsideCalls.push(page), setZoom: () => {} },
    );
    handleBookReaderKeyDown(
      host,
      outsideRoot,
      asDomDouble<Event>({ key: 'ArrowLeft', preventDefault() {}, stopPropagation() {} }),
      { ...state, readingDirection: 'rtl' },
      { navigate: (page) => outsideCalls.push(page), setZoom: () => {} },
    );
    assert.deepEqual(outsideCalls, [2, 2]);

    // Form-control guard: ignores keydown when target is an <input> or <textarea>
    const inputEl = new MockElement('input');
    const guardCalls: number[] = [];
    handleBookReaderKeyDown(
      host,
      outsideRoot,
      asDomDouble<Event>({ key: 'ArrowRight', target: inputEl, composedPath: () => [inputEl], preventDefault() {}, stopPropagation() {} }),
      state,
      { navigate: (page) => guardCalls.push(page), setZoom: () => {} },
    );
    assert.deepEqual(guardCalls, []);

    handleBookReaderKeyDown(
      host,
      root,
      asDomDouble<Event>({ key: 'Escape', preventDefault() {}, stopPropagation() {} }),
      state,
      { navigate: () => {}, setZoom: () => {} },
    );
    assert.equal(dispatched[0]?.type, 'sbc-reader-close');

    restoreBookReaderFocus(root, 'button[data-action="prev"]');
    assert.equal(nextFocused, 1);
    restoreBookReaderFocus(root, '[data-reader-stage="true"]');
    assert.equal(focusedCount, 1);
  });
});
