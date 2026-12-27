import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isRecord, pickStrings, safeJsonParse, toRecordArray, toStringRecord } from '../guards.ts';

describe('core guards', () => {
  it('distinguishes plain objects from arrays, null, and primitives', () => {
    assert.equal(isRecord({ a: 1 }), true);
    assert.equal(isRecord(Object.create(null)), true);
    assert.equal(isRecord(null), false);
    assert.equal(isRecord(undefined), false);
    assert.equal(isRecord([1, 2]), false);
    assert.equal(isRecord('str'), false);
    assert.equal(isRecord(42), false);
  });

  it('filters unknown inputs to plain record arrays', () => {
    assert.deepEqual(toRecordArray('bad'), []);
    assert.deepEqual(toRecordArray([{ id: 1 }, null, [2], 'x', { ok: true }]), [{ id: 1 }, { ok: true }]);
  });

  it('extracts string-valued dictionaries and ignores non-string values', () => {
    assert.equal(toStringRecord(null), undefined);
    assert.equal(toStringRecord(['a']), undefined);
    assert.deepEqual(toStringRecord({ a: '1', b: 2, c: 'three', d: null }), { a: '1', c: 'three' });
  });

  it('parses valid JSON safely and returns null on malformed JSON', () => {
    assert.deepEqual(safeJsonParse('{"ok":true}'), { ok: true });
    assert.equal(safeJsonParse('{bad-json'), null);
  });

  it('picks string properties with optional non-empty enforcement', () => {
    const src = { a: 'hello', b: '   ', c: 123 };
    assert.deepEqual(pickStrings(src, ['a', 'b', 'c']), { a: 'hello', b: '   ' });
    assert.deepEqual(pickStrings(src, ['a', 'b', 'c'], true), { a: 'hello' });
  });
});
