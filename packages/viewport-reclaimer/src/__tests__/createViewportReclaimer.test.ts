import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createViewportReclaimer,
  getDefaultViewportReclaimer,
  resetDefaultViewportReclaimer,
  type ViewportIntersectionRecordLike,
  type ViewportTargetLike,
} from '../index.ts';

describe('@openwebclient/viewport-reclaimer', () => {
  it('reclaims offscreen elements, skips pinned nodes, and restores on re-entry', () => {
    let emit: ((entries: ReadonlyArray<ViewportIntersectionRecordLike>) => void) | null = null;
    let disconnected = 0;
    const observed = new Set<ViewportTargetLike>();

    const reclaimer = createViewportReclaimer({
      reclaimDelayMs: 0,
      observerFactory: (cb) => {
        emit = cb;
        return {
          observe: (el) => observed.add(el),
          unobserve: (el) => observed.delete(el),
          disconnect: () => {
            disconnected += 1;
            observed.clear();
          },
        };
      },
    });

    const card: ViewportTargetLike = { id: 'card-1' };
    let enters = 0;
    let leaves = 0;
    let pinned = false;

    const unsub = reclaimer.observe(card, {
      onEnter: () => { enters += 1; },
      onLeave: () => { leaves += 1; },
      isPinned: () => pinned,
    });

    assert.ok(emit);
    const trigger: (entries: ReadonlyArray<ViewportIntersectionRecordLike>) => void = emit;
    trigger([{ target: card, isIntersecting: true }]);
    assert.equal(enters, 1);

    pinned = true;
    trigger([{ target: card, isIntersecting: false }]);
    assert.equal(leaves, 0);

    pinned = false;
    trigger([{ target: card, isIntersecting: false }]);
    assert.equal(leaves, 1);
    assert.equal(reclaimer.getStats().totalReclamations, 1);

    trigger([{ target: card, isIntersecting: true }]);
    assert.equal(enters, 2);
    assert.equal(reclaimer.getStats().totalRestorations, 1);

    unsub();
    assert.equal(disconnected, 1);
    assert.equal(reclaimer.getStats().observedCount, 0);
  });

  it('cancels pending eviction timers cleanly on unobserve/destroy with zero leaks', async () => {
    let emit: ((entries: ReadonlyArray<ViewportIntersectionRecordLike>) => void) | null = null;
    let disconnects = 0;

    const reclaimer = createViewportReclaimer({
      reclaimDelayMs: 30,
      observerFactory: (cb) => {
        emit = cb;
        return {
          observe: () => {},
          unobserve: () => {},
          disconnect: () => { disconnects += 1; },
        };
      },
    });

    const a: ViewportTargetLike = { id: 'a' };
    const b: ViewportTargetLike = { id: 'b' };
    let leaves = 0;
    reclaimer.observe(a, { onEnter: () => {}, onLeave: () => { leaves += 1; } });
    reclaimer.observe(b, { onEnter: () => {}, onLeave: () => { leaves += 1; } });

    assert.ok(emit);
    const trigger: (entries: ReadonlyArray<ViewportIntersectionRecordLike>) => void = emit;
    trigger([
      { target: a, isIntersecting: false },
      { target: b, isIntersecting: false },
    ]);

    reclaimer.unobserve(a);
    reclaimer.destroy();
    await new Promise((r) => setTimeout(r, 50));

    assert.equal(leaves, 0);
    assert.equal(disconnects, 1);
    assert.equal(reclaimer.getStats().observedCount, 0);
  });

  it('resets the default singleton cleanly', () => {
    const first = getDefaultViewportReclaimer();
    resetDefaultViewportReclaimer();
    const second = getDefaultViewportReclaimer();
    assert.notEqual(first, second);
    resetDefaultViewportReclaimer();
  });
});
