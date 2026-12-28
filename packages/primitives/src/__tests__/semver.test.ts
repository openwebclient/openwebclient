import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { compareSemver, parseSemverTuple } from '../semver.ts';

describe('primitives/semver', () => {
  it('parses semver strings including v-prefixes, prerelease/build tags, partial and invalid inputs', () => {
    assert.deepEqual(parseSemverTuple('1.2.3'), [1, 2, 3]);
    assert.deepEqual(parseSemverTuple('V2.10.4-rc.1'), [2, 10, 4]);
    assert.deepEqual(parseSemverTuple('3.4.5+build-9'), [3, 4, 5]);
    assert.deepEqual(parseSemverTuple('1.2'), [1, 2, 0]);
    assert.deepEqual(parseSemverTuple('4'), [4, 0, 0]);
    assert.deepEqual(parseSemverTuple(''), [0, 0, 0]);
    assert.deepEqual(parseSemverTuple('invalid.-2.x'), [0, 0, 0]);
  });

  it('compares major, minor, and patch segments numerically', () => {
    assert.equal(compareSemver('1.2.3', '1.2.4'), -1);
    assert.equal(compareSemver('1.2.3', '1.3.0'), -1);
    assert.equal(compareSemver('1.9.9', '2.0.0'), -1);
    assert.equal(compareSemver('2.0.0', '1.9.9'), 1);
    assert.equal(compareSemver('1.4.0', '1.3.9'), 1);
    assert.equal(compareSemver('1.2.10', '1.2.2'), 1);
    assert.equal(compareSemver('v1.5.0-rc1', '1.5.0'), 0);
    assert.equal(compareSemver('1.0.0+meta', '1.0.0'), 0);
  });
});
