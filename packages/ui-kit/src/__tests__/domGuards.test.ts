import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  appendChildSafe,
  asInteractiveElement,
  clearMediaElementNode,
  getEventDetailRecord,
  isElementDisabled,
  isKeyboardEventLike,
  isObjectLike,
  parseJsonRecord,
  readElementChecked,
  readElementValue,
  readRecordBoolean,
  readRecordNumber,
  readRecordString,
  setControlDisabled,
  setElementHidden,
  writeElementChecked,
  writeElementValue,
} from '../domGuards.ts';

describe('domGuards', () => {
  it('narrows objects, controls, values, checked states, and disabled/hidden flags', () => {
    assert.equal(isObjectLike(null), false);
    assert.equal(isObjectLike({}), true);
    assert.equal(asInteractiveElement({ nope: true }), null);

    const node = {
      tagName: 'INPUT',
      value: 'init',
      checked: false,
      disabled: false,
      hidden: false,
      attrs: new Map<string, string>(),
      setAttribute(k: string, v: string) { this.attrs.set(k, v); },
      removeAttribute(k: string) { this.attrs.delete(k); },
    };

    assert.ok(asInteractiveElement(node));
    assert.equal(readElementValue(node), 'init');
    writeElementValue(node, 'updated');
    assert.equal(readElementValue(node), 'updated');

    assert.equal(readElementChecked(node), false);
    writeElementChecked(node, true);
    assert.equal(readElementChecked(node), true);

    const holder: object = { el: node };
    const elTarget: Element = Reflect.get(holder, 'el');
    setControlDisabled(elTarget, true);
    assert.equal(isElementDisabled(node), true);
    assert.equal(node.attrs.get('aria-disabled'), 'true');
    setControlDisabled(elTarget, false);
    assert.equal(isElementDisabled(node), false);

    setElementHidden(elTarget, true);
    assert.equal(node.hidden, true);
    setElementHidden(elTarget, false);
    assert.equal(node.hidden, false);
  });

  it('extracts keyboard events, detail records, typed record fields, and JSON safely', () => {
    assert.equal(isKeyboardEventLike({ key: 'Enter' }), true);
    assert.equal(isKeyboardEventLike({}), false);

    assert.deepEqual(getEventDetailRecord({ detail: { ok: true } }), { ok: true });
    assert.equal(getEventDetailRecord({ detail: [1, 2] }), null);

    const rec = { s: 'abc', n: 42, badNum: Number.NaN, b: true };
    assert.equal(readRecordString(rec, 's'), 'abc');
    assert.equal(readRecordNumber(rec, 'n'), 42);
    assert.equal(readRecordNumber(rec, 'badNum'), undefined);
    assert.equal(readRecordBoolean(rec, 'b'), true);

    assert.deepEqual(parseJsonRecord('{"a":1}'), { a: 1 });
    assert.equal(parseJsonRecord('[1,2]'), null);
    assert.equal(parseJsonRecord('{bad'), null);
  });

  it('appends children safely and clears media tracks/src on teardown', () => {
    const appended: unknown[] = [];
    appendChildSafe({ appendChild: (c: unknown) => appended.push(c) }, 'child');
    assert.deepEqual(appended, ['child']);

    const track = { mode: 'showing', cues: [{ id: 1 }], removed: [] as unknown[], removeCue(c: unknown) { this.removed.push(c); } };
    let paused = false;
    let loaded = false;
    const media = {
      src: 'blob:123',
      textTracks: [track],
      pause: () => { paused = true; },
      removeAttribute: () => {},
      load: () => { loaded = true; },
    };

    clearMediaElementNode(media);
    assert.equal(paused, true);
    assert.equal(loaded, true);
    assert.equal(media.src, '');
    assert.equal(track.mode, 'disabled');
    assert.equal(track.removed.length, 1);
  });
});
