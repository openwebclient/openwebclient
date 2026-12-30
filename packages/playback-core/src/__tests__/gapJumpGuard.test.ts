import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createGapJumpGuard } from '#playback-core/playbackResilience';

describe('createGapJumpGuard', () => {
  it('enforces default maxJumps=3 within windowMs=10000 and evicts expired timestamps', () => {
    let clock = 1000;
    const guard = createGapJumpGuard({ now: () => clock });

    assert.equal(guard.allowJump(), true);
    clock += 2000;
    assert.equal(guard.allowJump(), true);
    clock += 2000;
    assert.equal(guard.allowJump(), true);

    // 4th jump within 10_000ms window is blocked
    clock += 1000; // t = 6000; oldest = 1000 (diff = 5000 <= 10000)
    assert.equal(guard.allowJump(), false);

    // At exact boundary t - oldest === 10000, still inside window (not evicted)
    clock = 11_000;
    assert.equal(guard.allowJump(), false);

    // 1ms past windowMs, oldest (1000) expires -> 1 jump slot opens
    clock = 11_001;
    assert.equal(guard.allowJump(), true);
    // Next oldest (3000) has not expired yet -> blocked again
    assert.equal(guard.allowJump(), false);
  });

  it('restores full jump budget immediately on reset()', () => {
    let clock = 500;
    const guard = createGapJumpGuard({ maxJumps: 2, windowMs: 10_000, now: () => clock });

    assert.equal(guard.allowJump(), true);
    assert.equal(guard.allowJump(), true);
    assert.equal(guard.allowJump(), false);

    guard.reset();
    assert.equal(guard.allowJump(), true);
    assert.equal(guard.allowJump(), true);
    assert.equal(guard.allowJump(), false);
  });
});
