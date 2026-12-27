import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createClientRouter, createDeviceContext, createEventBus, createInputManager, createSpatialDomNavigator } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { handleWorkbenchKeyDown } from '../workbenchKeyHandler.ts';

describe('workbench/panels/workbenchKeyHandler', () => {
  it('toggles DevTools on F2, jumps to search on /, and closes open overlays on Escape', async () => {
    const eventBus = createEventBus();
    const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
    const inputManager = createInputManager({ eventBus, deviceContext });
    const router = createClientRouter({
      eventBus,
      routes: WORKBENCH_ROUTES,
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
    });
    const spatialNav = createSpatialDomNavigator({ rootContainer: null, eventBus });

    let open = false;
    let searchFocused = 0;
    const inspector = { open: true };
    const devTools = {
      toggle: () => { open = !open; },
      isOpen: () => open,
      close: () => { open = false; },
    };

    const makeKeyEv = (key: string, shiftKey = false) =>
      asDomDouble<KeyboardEvent>({ key, shiftKey, defaultPrevented: false, target: null, preventDefault() {} });

    handleWorkbenchKeyDown(makeKeyEv('F2'), {
      getInputManager: () => inputManager,
      spatialNav,
      router,
      devTools,
      layoutInspectorEl: inspector,
    });
    assert.equal(open, true);
    assert.equal(inspector.open, false);

    handleWorkbenchKeyDown(makeKeyEv('Escape'), {
      getInputManager: () => inputManager,
      spatialNav,
      router,
      devTools,
      layoutInspectorEl: inspector,
    });
    assert.equal(open, false);

    handleWorkbenchKeyDown(makeKeyEv('/'), {
      getInputManager: () => inputManager,
      spatialNav,
      router,
      devTools,
      searchViewEl: { focusInput: () => { searchFocused += 1; } },
    });
    await Promise.resolve();
    assert.equal(router.getCurrent().path, '/search');
    assert.equal(searchFocused, 1);
  });
});
