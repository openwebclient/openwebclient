import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { appendStyleChildSafe, isStyleObjectLike } from '../domStyleHelpers.ts';

describe('domStyleHelpers', () => {
  it('narrows non-null object values and rejects primitives', () => {
    assert.equal(isStyleObjectLike({}), true);
    assert.equal(isStyleObjectLike([]), true);
    assert.equal(isStyleObjectLike(null), false);
    assert.equal(isStyleObjectLike(undefined), false);
    assert.equal(isStyleObjectLike('style'), false);
    assert.equal(isStyleObjectLike(42), false);
  });

  it('invokes appendChild safely on DOM mocks and ignores invalid parents', () => {
    const appended: unknown[] = [];
    const parent = {
      appendChild(node: unknown): void {
        appended.push(node);
      },
    };
    const child = { tagName: 'STYLE' };

    appendStyleChildSafe(parent, child);
    assert.deepEqual(appended, [child]);

    assert.doesNotThrow(() => {
      appendStyleChildSafe(null, child);
      appendStyleChildSafe({}, child);
      appendStyleChildSafe('not-an-object', child);
    });
  });
});
