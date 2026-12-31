import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mountOpenClientShell } from '@openwebclient/app-kit/app';
import {
  CORE_ROUTE_SLICES,
  ROUTE_TIER,
  bindRouteLoaders,
  compileRoutes,
  createTieredViewRegistry,
  type ExtendedAppViewId,
  type LazyViewLoader,
} from '@openwebclient/app-kit/routing';
import { bootWorkbench } from '../app.ts';

describe('workbench/app', () => {
  it('exports bootWorkbench cleanly without executing DOM bootstrap in SSR/Node', () => {
    assert.equal(typeof bootWorkbench, 'function');
  });

  it('warms @openwebclient/app-kit route prefetch on nav shadowRoot mouseover', async () => {
    const navTarget = new EventTarget();
    const holder: object = { r: navTarget, m: {} };
    const shadowRoot: ShadowRoot = Reflect.get(holder, 'r');
    const navEl = {
      layout: 'top-bar' as const,
      collapsible: false,
      items: [],
      activePath: '/',
      utilityState: { enabled: false, themeMode: 'dark' as const, inspectorOpen: false, devToolsOpen: false },
      profile: { label: '', initials: '', path: '' },
      menuOpen: false,
      closeMenu() {},
      shadowRoot,
    };
    const coreIds = CORE_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(coreIds.map((id) => [id, async () => ({ mount: () => {} })]));
    const coreHolder: object = { coreMap };
    const loaded: string[] = [];
    const registry = createTieredViewRegistry({ core: Reflect.get(coreHolder, 'coreMap'), loadExtended: async () => Reflect.get(holder, 'm') as Record<ExtendedAppViewId, LazyViewLoader> });
    const shell = mountOpenClientShell({
      navEl,
      routes: bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), registry, {
        ensureComponentsForView: async (v) => { loaded.push(v); if (v === 'search') throw new Error('ignore'); },
      }),
    });
    const ev = new Event('mouseover', { bubbles: true });
    Object.defineProperty(ev, 'target', { value: { closest: () => ({ getAttribute: () => '/search' }) } });
    navTarget.dispatchEvent(ev);
    await Promise.resolve();
    assert.equal(loaded.includes('search'), true);
    shell.unmount();
  });
});
