import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindContainerDisplayMatrix, type ContainerLayoutTarget } from '../containerLayoutObserver.ts';
import { sampleContinuousScaleSteps } from '../displayMatrix.ts';
import type { ResolvedDisplayLayout } from '../types.ts';

interface MockContainer extends ContainerLayoutTarget {
  width: number;
  height: number;
  attrs: Map<string, string>;
  cssVars: Map<string, string>;
}

function createMockContainer(width: number, height: number): MockContainer {
  const attrs = new Map<string, string>();
  const cssVars = new Map<string, string>();
  const box: MockContainer = {
    width,
    height,
    attrs,
    cssVars,
    getBoundingClientRect: () => ({ width: box.width, height: box.height }),
    setAttribute: (k, v) => { attrs.set(k, v); },
    style: { setProperty: (k, v) => { cssVars.set(k, v); } },
  };
  return box;
}

describe('containerLayoutObserver', () => {
  it('sweeps continuous 0->1 steps and returns cleanly to ResizeObserver on strictBinding(true)', () => {
    const steps = sampleContinuousScaleSteps(11);
    const prevRo = Reflect.get(globalThis, 'ResizeObserver');
    const roState: {
      cb: ((entries: ReadonlyArray<{ contentRect: { width: number; height: number } }>) => void) | null;
      disconnectCount: number;
    } = { cb: null, disconnectCount: 0 };

    class FakeResizeObserver {
      constructor(cb: (entries: ReadonlyArray<{ contentRect: { width: number; height: number } }>) => void) {
        roState.cb = cb;
      }
      observe(): void {}
      disconnect(): void { roState.disconnectCount += 1; }
    }

    Reflect.set(globalThis, 'ResizeObserver', FakeResizeObserver);

    try {
      const box = createMockContainer(1280, 800);
      const events: ResolvedDisplayLayout[] = [];
      const ctrl = bindContainerDisplayMatrix(box, { targetId: 'desktop-web', clientClass: 'browser' }, {
        onChange: (layout) => events.push(layout),
      });

      assert.equal(ctrl.getLayout().mode, 'desktop-standard');
      const seenModes = new Set<string>();

      for (const step of steps) {
        const res = ctrl.setOverrideScale(step.scale);
        seenModes.add(res.mode);
        assert.equal(res.containerWidth, step.width);
        assert.equal(box.attrs.get('data-layout-override'), 'true');
        assert.equal(box.attrs.get('data-layout-scale'), step.scale.toFixed(2));
      }

      assert.deepEqual([...seenModes], ['mobile-compact', 'tablet-split', 'desktop-standard', 'desktop-wide']);

      const restored = ctrl.setStrictBinding(true);
      assert.equal(restored.strictBinding, true);
      assert.equal(restored.mode, 'desktop-standard');
      assert.equal(box.attrs.get('data-layout-strict'), 'true');

      roState.cb?.([{ contentRect: { width: 390, height: 844 } }]);
      assert.equal(ctrl.getLayout().mode, 'mobile-compact');
      assert.equal(ctrl.getLayout().navChrome, 'bottom-bar');

      roState.cb?.([{ contentRect: { width: 768, height: 1024 } }]);
      assert.equal(ctrl.getLayout().mode, 'tablet-split');

      roState.cb?.([{ contentRect: { width: 1440, height: 900 } }]);
      assert.equal(ctrl.getLayout().mode, 'desktop-wide');

      roState.cb?.([{ contentRect: { width: 1280, height: 800 } }]);
      assert.equal(ctrl.getLayout().mode, 'desktop-standard');

      const tvLayout = ctrl.setDeviceContext({ targetId: 'tizen', clientClass: 'smart-tv' });
      assert.equal(tvLayout.mode, 'tv-10ft');

      const beforeDisconnect = events.length;
      ctrl.disconnect();
      ctrl.disconnect();
      assert.equal(roState.disconnectCount, 1);

      roState.cb?.([{ contentRect: { width: 390, height: 844 } }]);
      assert.equal(events.length, beforeDisconnect);
    } finally {
      Reflect.set(globalThis, 'ResizeObserver', prevRo);
    }
  });

  it('falls back cleanly to window.resize and stamps DOM attributes and CSS vars', () => {
    const box390 = createMockContainer(390, 844);
    const c1 = bindContainerDisplayMatrix(box390, { targetId: 'desktop-web' });
    assert.equal(box390.attrs.get('data-layout-mode'), 'mobile-compact');
    assert.equal(box390.attrs.get('data-nav-chrome'), 'bottom-bar');
    assert.equal(box390.cssVars.get('--sbc-grid-cols'), '1');
    assert.equal(box390.cssVars.get('--sbc-min-hit-target'), '44px');
    c1.disconnect();

    const prevRo = Reflect.get(globalThis, 'ResizeObserver');
    const prevWin = Reflect.get(globalThis, 'window');
    const listeners = new Set<() => void>();

    Reflect.set(globalThis, 'ResizeObserver', undefined);
    Reflect.set(globalThis, 'window', {
      innerWidth: 1280,
      innerHeight: 800,
      location: { search: '' },
      addEventListener: (_ev: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_ev: string, fn: () => void) => listeners.delete(fn),
    });

    try {
      const box = createMockContainer(0, 0);
      const ctrl = bindContainerDisplayMatrix(box, { targetId: 'desktop-web' });
      assert.equal(ctrl.getLayout().mode, 'desktop-standard');
      assert.equal(listeners.size, 1);

      box.width = 400;
      box.height = 800;
      for (const fn of listeners) fn();
      assert.equal(ctrl.getLayout().mode, 'mobile-compact');

      ctrl.setOverrideMode('tv-10ft');
      assert.equal(ctrl.getLayout().mode, 'tv-10ft');
      assert.equal(ctrl.refresh().mode, 'tv-10ft');

      ctrl.disconnect();
      assert.equal(listeners.size, 0);
    } finally {
      Reflect.set(globalThis, 'ResizeObserver', prevRo);
      Reflect.set(globalThis, 'window', prevWin);
    }
  });
});
