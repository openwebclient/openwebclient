import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isRecord } from '../guards.ts';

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
});
