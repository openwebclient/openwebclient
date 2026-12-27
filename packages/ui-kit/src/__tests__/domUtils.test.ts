import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BaseElement,
  bindRovingFocusRow,
  emitComponentEvent,
  escapeHtml,
  isKeyboardEventLike,
  parseJsonRecord,
  sanitizeCssUrl,
} from '../domUtils.ts';

describe('domUtils barrel', () => {
  it('re-exports base element, guard, HTML, and interaction helpers', () => {
    assert.equal(typeof BaseElement, 'function');
    assert.equal(typeof bindRovingFocusRow, 'function');
    assert.equal(typeof emitComponentEvent, 'function');
    assert.equal(escapeHtml('<b>'), '&lt;b&gt;');
    assert.equal(sanitizeCssUrl('https://cdn.example/a.png'), 'https://cdn.example/a.png');
    assert.equal(isKeyboardEventLike({ key: 'Escape' }), true);
    assert.deepEqual(parseJsonRecord('{"ok":true}'), { ok: true });
  });
});
