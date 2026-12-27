import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ROLE_PERSPECTIVES } from '../rolePerspectiveData.ts';

describe('workbench/rolePerspectiveData', () => {
  it('defines all 6 stakeholder perspectives with metrics and highlights', () => {
    assert.equal(ROLE_PERSPECTIVES.length, 6);
    assert.deepEqual(
      ROLE_PERSPECTIVES.map((r) => r.id),
      ['designer', 'staff', 'em-pm', 'cto', 'founder', 'researcher'],
    );
    for (const entry of ROLE_PERSPECTIVES) {
      assert.ok(entry.headline.length > 0);
      assert.ok(entry.metrics.length >= 2);
      assert.ok(entry.highlights.length >= 2);
    }
  });
});
