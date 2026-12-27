import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindContainerDisplayMatrix } from '#layout/containerLayoutObserver';
import { SbcLayoutInspector } from '../SbcLayoutInspector.ts';
import { mountComponent } from '#test-harness';

describe('SbcLayoutInspector', () => {
  it('blocks presets while strictBinding is ON and resets TV deviceContext on 0->1 scale scrub', () => {
    const attrs = new Map<string, string>();
    const target = {
      clientWidth: 1280,
      clientHeight: 720,
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
    };

    const ctrl = bindContainerDisplayMatrix(target, { targetId: 'desktop-web', clientClass: 'browser', inputMode: 'pointer' });
    const inspector = new SbcLayoutInspector();
    inspector.attachController(ctrl);

    assert.equal(inspector.applyPreset('tv-1080p'), null, 'Strict Binding ON must block preset override');
    inspector.setStrictBinding(false);

    const tvLayout = inspector.applyPreset('tv-1080p');
    assert.equal(tvLayout?.mode, 'tv-10ft');

    const mobileScrub = inspector.setScale(0.08);
    assert.equal(mobileScrub?.mode, 'mobile-compact', 'Scrubbing scale to 0.08 after TV preset must enter mobile-compact');
    assert.equal(attrs.get('data-layout-mode'), 'mobile-compact');

    const wideScrub = inspector.setScale(0.9);
    assert.equal(wideScrub?.mode, 'desktop-wide', 'Scrubbing scale to 0.90 after TV preset must enter desktop-wide');

    const strictBack = inspector.setStrictBinding(true);
    assert.equal(strictBack?.mode, 'desktop-standard');
    ctrl.disconnect();
  });

  it('toggles open drawer, rotates dimensions, and runs continuous sweep', () => {
    const target = { clientWidth: 1280, clientHeight: 720, setAttribute: () => {} };
    const ctrl = bindContainerDisplayMatrix(target, { targetId: 'desktop-web' });
    const { el, root, dispatched } = mountComponent(SbcLayoutInspector, { props: { syncUrl: false } });
    el.attachController(ctrl);

    root.querySelector('button[data-action="toggle"]')?.click();
    assert.equal(el.open, true);
    assert.equal(dispatched.at(-1)?.type, 'sbc-layout-inspector-toggle');

    el.setStrictBinding(false);
    const rotated = el.rotateDimensions();
    assert.equal(rotated?.containerWidth, 720);
    assert.equal(rotated?.containerHeight, 1280);

    const sweep = el.runSweep(5);
    assert.equal(sweep?.totalSteps, 5);
    ctrl.disconnect();
  });
});
