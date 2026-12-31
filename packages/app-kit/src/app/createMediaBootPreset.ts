import type {
  BootEnvContext,
  BootMountContext,
  BootPrepareContext,
  BootServicesContext,
  SpaBootPipelineOptions,
} from '@build-once-spa/app-boot';
import { createClientRouter } from '@build-once-spa/client-router';
import { createEventBus } from '@openwebclient/core/eventBus';
import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import { createReactiveStore } from '@openwebclient/core/store/index';
import type { DeviceContext } from '@openwebclient/platform/types';
import { createDeviceContext } from '@openwebclient/platform/deviceContext';
import { bindInputModalityDom, createInputManager } from '@openwebclient/platform/input';
import { createSpatialDomNavigator } from '@openwebclient/platform/spatialDomNavigator';
import { getComponentMemoryStats } from '@openwebclient/ui-kit/dom-utils';
import { createAppOpsSignalsClient } from '../shell/opsSignalsClient.ts';
import { assertNavItemsCoveredByRoutes, assertRoutesCoveredByRegistry, type AppViewId } from '../routing/index.ts';
import { mountOpenClientShell } from './mountOpenClientShell.ts';
import type {
  MediaBootPresetMounted,
  MediaBootPresetOptions,
  MediaBootPresetServices,
  ShellUtilityStateInput,
} from './types.ts';

/**
 * Tier 2 OpenClient media boot preset returning `prepare`, `services`, `mount`,
 * and `preloadRoute` hooks compatible with `createSpaBootPipeline`.
 */
export const createMediaBootPreset = <TEnv = undefined, TCtx = unknown, TView extends AppViewId = AppViewId>(
  options: MediaBootPresetOptions<TEnv, TCtx, TView>,
): Pick<
  SpaBootPipelineOptions<TEnv, undefined, MediaBootPresetServices<TView>, MediaBootPresetMounted<TCtx, TView>>,
  'prepare' | 'services' | 'mount' | 'preloadRoute'
> => ({
  prepare: async (_ctx: BootEnvContext<TEnv>): Promise<undefined> => {
    assertRoutesCoveredByRegistry(options.routes, options.viewRegistry);
    if (options.navItems) assertNavItemsCoveredByRoutes(options.navItems, options.routes);
    await options.registerShellComponents?.();
    options.initTheme?.();
    return undefined;
  },

  services: (ctx: BootPrepareContext<TEnv, undefined>): MediaBootPresetServices<TView> => {
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const targetDoc = options.getTargetDocument
      ? options.getTargetDocument(ctx.env)
      : (typeof document !== 'undefined' ? document : null);
    const { shellEl } = options.getShellElements(ctx.env);

    let deviceContext = createDeviceContext({
      targetId: options.getInitialTargetId?.(ctx.env) || 'desktop-web',
    });
    let inputManager = createInputManager({ eventBus, deviceContext });
    let cleanupModality = targetDoc
      ? bindInputModalityDom({ targetDocument: targetDoc, inputManager, eventBus })
      : () => {};
    ctx.onDispose(() => cleanupModality());

    const router = createClientRouter<TView>({
      eventBus,
      routes: options.routes.map((r) => ({ path: r.path, view: r.view })),
    });
    const spatialNav = shellEl ? createSpatialDomNavigator({ rootContainer: shellEl, eventBus }) : null;
    const { opsSignals } = createAppOpsSignalsClient({
      app: options.appName,
      targetId: deviceContext.targetId,
      getMountedCount: () => getComponentMemoryStats().mountedCount,
      getReclaimedCount: () => getDefaultViewportReclaimer().getStats().reclaimedCount,
    });

    const switchDeviceTarget = (targetId: string): DeviceContext => {
      cleanupModality();
      deviceContext = createDeviceContext({ targetId });
      inputManager = createInputManager({ eventBus, deviceContext });
      cleanupModality = targetDoc
        ? bindInputModalityDom({ targetDocument: targetDoc, inputManager, eventBus })
        : () => {};
      return deviceContext;
    };

    return {
      eventBus,
      store,
      router,
      spatialNav,
      opsSignals,
      getDeviceContext: () => deviceContext,
      getInputManager: () => inputManager,
      switchDeviceTarget,
    };
  },

  mount: (ctx: BootServicesContext<TEnv, undefined, MediaBootPresetServices<TView>>): MediaBootPresetMounted<TCtx, TView> => {
    if (!ctx.services) throw new Error('Media boot services were not initialized');

    const { viewHostEl = null, mainEl = null, shellEl = null, navEl = null } = options.getShellElements(ctx.env);
    const shell = mountOpenClientShell<TCtx, TView>({
      viewHostEl,
      mainEl,
      shellEl,
      navEl,
      ...(options.navItems ? { navItems: options.navItems } : {}),
      routes: options.routes,
      viewRegistry: options.viewRegistry,
      getDeviceContext: ctx.services.getDeviceContext,
      opsSignals: ctx.services.opsSignals,
      getMountedCount: () => getComponentMemoryStats().mountedCount,
      getReclaimedCount: () => getDefaultViewportReclaimer().getStats().reclaimedCount,
      ...(options.ensureComponentsForView ? { ensureComponentsForView: options.ensureComponentsForView } : {}),
      ...(options.areComponentsLoadedForView ? { areComponentsLoadedForView: options.areComponentsLoadedForView } : {}),
      ...(options.onDisplaySync ? { onDisplaySync: options.onDisplaySync } : {}),
      ...(options.onLeaveView
        ? {
            onLeaveView: (previousView: AppViewId, nextView: AppViewId) => {
              options.onLeaveView?.(previousView, nextView, ctx.env);
            },
          }
        : {}),
      ...(options.onUtilityState
        ? {
            onUtilityState: (opts: ShellUtilityStateInput) => options.onUtilityState?.(opts, ctx.env),
          }
        : {}),
    });

    ctx.onDispose(() => shell.unmount());
    return { shell };
  },

  preloadRoute: async (
    ctx: BootMountContext<TEnv, undefined, MediaBootPresetServices<TView>, MediaBootPresetMounted<TCtx, TView>>,
  ): Promise<void> => {
    if (!ctx.services) return;
    const current = ctx.services.router.resolveCurrent();
    const view = options.resolveView?.(current.path) ?? current.matched?.view ?? options.routes[0]?.view;
    if (!view) return;
    await Promise.all([
      options.ensureComponentsForView?.(view),
      options.viewRegistry.load(view),
      options.onPreloadView?.(view, ctx),
    ]);
  },
});
