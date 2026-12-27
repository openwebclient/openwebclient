import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createViewportReclaimer,
  getDefaultViewportReclaimer,
  resetDefaultViewportReclaimer,
} from '#core/memory/createViewportReclaimer';

function createFakeObserverFactory() {
  let cb: IntersectionObserverCallback | null = null;
  const observed = new Set<unknown>();
  const factory = (callback: IntersectionObserverCallback) => {
    cb = callback;
    return {
      observe(target: Element) { observed.add(target); },
      unobserve(target: Element) { observed.delete(target); },
      disconnect() { observed.clear(); },
    };
  };
  const trigger = (target: unknown, isIntersecting: boolean) => {
    if (cb) {
      Reflect.apply(cb, undefined, [[{ target, isIntersecting }]]);
    }
  };
  return { factory, observed, trigger };
}

describe('createViewportReclaimer', () => {
  it('should reclaim off-screen elements after delay, cancel on scroll reversal, and honor focus-pin invariant', async () => {
    const { factory, observed, trigger } = createFakeObserverFactory();
    const reclaimer = createViewportReclaimer({ reclaimDelayMs: 25, observerFactory: factory });
    const target = { id: 'rail-1' };
    let leaves = 0;
    let enters = 0;
    let pinned = true;

    const unsub: unknown = Reflect.apply(reclaimer.observe, reclaimer, [
      target,
      {
        isPinned: () => pinned,
        onLeave: () => { leaves += 1; },
        onEnter: () => { enters += 1; },
      },
    ]);
    assert.equal(observed.has(target), true);

    trigger(target, false);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(leaves, 0);
    assert.equal(reclaimer.getStats().reclaimedCount, 0);

    pinned = false;
    trigger(target, false);
    trigger(target, true);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(leaves, 0);

    trigger(target, false);
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(leaves, 1);
    assert.equal(reclaimer.getStats().reclaimedCount, 1);
    assert.equal(reclaimer.getStats().totalReclamations, 1);

    trigger(target, true);
    assert.equal(enters, 2);
    assert.equal(reclaimer.getStats().reclaimedCount, 0);
    assert.equal(reclaimer.getStats().totalRestorations, 1);

    assert.equal(typeof unsub, 'function');
    if (typeof unsub === 'function') {
      Reflect.apply(unsub, undefined, []);
    }
    assert.equal(observed.has(target), false);
    reclaimer.destroy();
  });

  it('should provide and reset a singleton default viewport reclaimer', () => {
    resetDefaultViewportReclaimer();
    const a = getDefaultViewportReclaimer();
    const b = getDefaultViewportReclaimer();
    assert.equal(a, b);
    resetDefaultViewportReclaimer();
    const c = getDefaultViewportReclaimer();
    assert.notEqual(a, c);
  });
});
