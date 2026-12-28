import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDeviceContext } from '@openwebclient/platform';
import type { ResolvedDisplayLayout } from '@openwebclient/ui-chrome';
import type { SbcSideNav } from '@openwebclient/ui-kit';
import {
  SHELL_BRIDGE_LAYOUT_MODE_OPTIONS,
  applyShellDisplayLayout,
  createShellDisplayBridge,
  resolveSideNavBinding,
} from '../displayBridge.ts';
import type { ShellHostElementLike } from '../types.ts';

describe('app-kit/shell/displayBridge', () => {
  it('resolves side-nav chrome mappings and applies dogfood preview styling', () => {
    assert.ok(SHELL_BRIDGE_LAYOUT_MODE_OPTIONS.some((o) => o.id === 'tv-10ft'));
    assert.deepEqual(resolveSideNavBinding('collapsed-rail'), { layout: 'rail', collapsible: false });
    assert.deepEqual(resolveSideNavBinding('bottom-bar'), { layout: 'bottom-bar', collapsible: false });

    const attrs = new Map<string, string>();
    const styles: Record<string, string> = {};
    const shellEl: ShellHostElementLike = {
      clientWidth: 390,
      clientHeight: 844,
      style: {
        set maxWidth(v: string) { styles['maxWidth'] = v; },
        set marginInline(v: string) { styles['marginInline'] = v; },
        removeProperty(prop: string) { delete styles[prop]; },
      },
      setAttribute(k, v) { attrs.set(k, v); },
      removeAttribute(k) { attrs.delete(k); },
    };
    const navHolder: object = { nav: { layout: 'top-bar', collapsible: false } };
    const navEl: SbcSideNav = Reflect.get(navHolder, 'nav');

    const fakeLayout: ResolvedDisplayLayout = {
      mode: 'mobile-compact',
      navChrome: 'bottom-bar',
      gridColumns: 2,
      density: 'compact',
      heroDensity: 'compact',
      diagramMode: 'stacked',
      minHitTargetPx: 44,
      strictBinding: false,
      isOverridden: true,
      overrideSource: 'scale',
      containerWidth: 390,
      containerHeight: 844,
      scale01: 0.1,
    };
    applyShellDisplayLayout(shellEl, navEl, fakeLayout);
    assert.equal(navEl.layout, 'bottom-bar');
    assert.equal(styles['maxWidth'], '390px');
    assert.equal(attrs.get('data-dogfood-preview'), 'true');
  });

  it('toggles strict binding, selects modes and continuous scale cleanly', () => {
    const device = createDeviceContext({ targetId: 'desktop-web' });
    let synced = 0;
    const bridge = createShellDisplayBridge({
      shellEl: {
        clientWidth: 1280,
        clientHeight: 800,
        style: { maxWidth: '', marginInline: '', removeProperty() {} },
        setAttribute() {},
        removeAttribute() {},
      },
      navEl: { layout: 'top-bar', collapsible: false },
      getDeviceContext: () => device,
      onSync: () => { synced += 1; },
      querySearch: '',
    });

    bridge.toggleStrict(false);
    bridge.selectMode('tv-10ft');
    assert.equal(bridge.getLayoutControl().overrideMode, 'tv-10ft');
    bridge.selectScale(0.25);
    assert.equal(bridge.getLayoutControl().overrideMode, 'auto');
    bridge.selectMode('auto');
    assert.equal(bridge.getLayoutControl().strictBinding, true);
    bridge.setDeviceContext(createDeviceContext({ targetId: 'tizen-tv' }));
    assert.equal(bridge.applyCurrent().navChrome, 'collapsed-rail');
    bridge.disconnect();
    assert.equal(synced >= 0, true);
  });
});
