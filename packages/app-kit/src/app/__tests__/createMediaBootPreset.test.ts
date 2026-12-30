import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSpaBootPipeline } from '@build-once-spa/app-boot';
import { createMediaBootPreset } from '../createMediaBootPreset.ts';
import type { AppNavItem, AppRouteMeta, AppViewId, TieredViewRegistry } from '../../routing/index.ts';

describe('createMediaBootPreset', () => {
  it('wires prepare, services, mount, and preloadRoute into createSpaBootPipeline with LIFO dispose', async () => {
    const order: string[] = [];
    const routes: ReadonlyArray<AppRouteMeta<AppViewId>> = [{ path: '/', view: 'home', label: 'Home' }];
    const navItems: ReadonlyArray<AppNavItem> = [{ path: '/', label: 'Home' }];
    const viewRegistry: TieredViewRegistry<unknown> = {
      getCached: () => null,
      load: async (view) => {
        order.push(`view:load:${view}`);
        return { mount: () => {}, update: () => {} };
      },
    };

    const preset = createMediaBootPreset({
      appName: 'test-media-app',
      routes,
      navItems,
      viewRegistry,
      registerShellComponents: async () => {
        order.push('registerShell');
      },
      initTheme: () => {
        order.push('initTheme');
      },
      getShellElements: () => ({}),
      getTargetDocument: () => null,
      ensureComponentsForView: async (view) => {
        order.push(`components:${view}`);
      },
      onPreloadView: async (view) => {
        order.push(`preload:${view}`);
      },
    });

    const pipeline = createSpaBootPipeline({
      ...preset,
      start: () => {
        order.push('start');
      },
    });

    const handle = await pipeline.boot();
    assert.ok(handle.services?.eventBus);
    assert.ok(handle.services?.store);
    assert.ok(handle.services?.router);
    assert.ok(handle.mounted?.shell);
    assert.equal(handle.services?.getDeviceContext().targetId, 'desktop-web');

    const switched = handle.services?.switchDeviceTarget('tizen-tv');
    assert.equal(switched?.targetId, 'tizen-tv');
    assert.equal(handle.services?.getDeviceContext().targetId, 'tizen-tv');

    assert.deepEqual(order, [
      'registerShell',
      'initTheme',
      'components:home',
      'view:load:home',
      'preload:home',
      'start',
    ]);

    await handle.dispose();
    assert.equal(handle.isDisposed(), true);
  });
});
