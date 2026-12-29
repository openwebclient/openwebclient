import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeProfileDowngradePlan, PROFILE_AVATARS, PROFILE_BACKDROPS } from '../profileAssets.ts';

describe('account/profileAssets', () => {
  it('exposes avatar/backdrop tokens and computes non-primary downgrade plan', () => {
    assert.ok(PROFILE_AVATARS.length >= 5);
    assert.ok(PROFILE_BACKDROPS.length >= 4);

    const plan = computeProfileDowngradePlan(
      [
        { id: 'p-1', isPrimary: true },
        { id: 'p-2' },
        { id: 'p-3' },
      ],
      1,
    );
    assert.equal(plan.overLimit, true);
    assert.equal(plan.excessCount, 2);
    assert.deepEqual(plan.removableIds, ['p-2', 'p-3']);
  });
});
