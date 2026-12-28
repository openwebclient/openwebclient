import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mockFactory } from '../mockFactory.ts';

describe('primitives/mockFactory', () => {
  it('merges immutable domain defaults with selective overrides', () => {
    const buildUser = mockFactory({ id: 'u-1', role: 'viewer' });
    assert.deepEqual(buildUser(), { id: 'u-1', role: 'viewer' });
    assert.deepEqual(buildUser({ role: 'admin' }), { id: 'u-1', role: 'admin' });
    const badFactory: (...args: unknown[]) => unknown = (...args) =>
      Reflect.apply(mockFactory, undefined, args);
    assert.throws(() => badFactory(null), TypeError);
  });
});
