import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { constantTimeHexEqual, fnv1aHash } from '../hash.ts';

describe('primitives/hash', () => {
  it('computes deterministic unsigned 32-bit FNV-1a hashes', () => {
    assert.equal(fnv1aHash(''), 0x811c9dc5);
    assert.equal(fnv1aHash('foobar'), 0xbf9cf968);
    assert.equal(fnv1aHash('exp:user-1'), fnv1aHash('exp:user-1'));
    assert.notEqual(fnv1aHash('exp:user-1'), fnv1aHash('exp:user-2'));
    assert.ok(fnv1aHash('test-input') >= 0 && fnv1aHash('test-input') <= 0xffffffff);
  });

  it('performs constant-time equality checks rejecting empty strings, length mismatches, and differing characters', () => {
    const digest = 'a'.repeat(64);
    assert.equal(constantTimeHexEqual(digest, digest), true);
    assert.equal(constantTimeHexEqual('deadbeef', 'deadbeef'), true);
    assert.equal(constantTimeHexEqual('', ''), false);
    assert.equal(constantTimeHexEqual('abc', 'abcd'), false);
    assert.equal(constantTimeHexEqual('abcd', 'abc'), false);
    assert.equal(constantTimeHexEqual('deadbeef', 'deadbeee'), false);
    assert.equal(constantTimeHexEqual('0eadbeef', 'deadbeef'), false);
  });
});
