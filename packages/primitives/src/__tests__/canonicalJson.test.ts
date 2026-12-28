import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canonicalJsonStringify } from '../canonicalJson.ts';

describe('primitives/canonicalJson', () => {
  it('sorts object keys deterministically across nested objects and preserves array order', () => {
    assert.equal(
      canonicalJsonStringify({ z: 1, a: { d: 4, c: 3 }, b: [{ y: 2, x: 1 }, null, 'hi', true] }),
      '{"a":{"c":3,"d":4},"b":[{"x":1,"y":2},null,"hi",true],"z":1}',
    );
  });

  it('handles primitives, empty containers, omitted object properties, and nullish array slots', () => {
    assert.equal(canonicalJsonStringify(null), 'null');
    assert.equal(canonicalJsonStringify(undefined), 'null');
    assert.equal(canonicalJsonStringify(42), '42');
    assert.equal(canonicalJsonStringify('abc'), '"abc"');
    assert.equal(canonicalJsonStringify(false), 'false');
    assert.equal(canonicalJsonStringify({}), '{}');
    assert.equal(canonicalJsonStringify([]), '[]');
    assert.equal(
      canonicalJsonStringify({ b: 2, skip: undefined, fn: () => 1, sym: Symbol('s'), a: 1 }),
      '{"a":1,"b":2}',
    );
    assert.equal(canonicalJsonStringify([1, undefined, () => 2, Symbol('x'), 3]), '[1,null,null,null,3]');
  });

  it('throws TypeError on circular object and array structures', () => {
    const circularObj: { self?: unknown } = {};
    circularObj.self = circularObj;
    assert.throws(() => canonicalJsonStringify(circularObj), TypeError);

    const circularArr: unknown[] = [];
    circularArr.push(circularArr);
    assert.throws(() => canonicalJsonStringify(circularArr), TypeError);
  });

  it('handles shared non-circular DAG references cleanly', () => {
    const shared = { b: 2, a: 1 };
    assert.equal(
      canonicalJsonStringify({ second: shared, first: shared }),
      '{"first":{"a":1,"b":2},"second":{"a":1,"b":2}}',
    );
  });
});
