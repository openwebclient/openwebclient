import {
  createSpaBootPipeline,
  type BootEnvContext,
  type BootMountContext,
  type BootPrepareContext,
  type BootServicesContext,
  type SpaBootPipeline,
} from '@build-once-spa/app-boot';
import { createClientRouter } from '@build-once-spa/client-router';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createReactiveStore } from '@openwebclient/core/store/index';
import { createSpatialDomNavigator } from '@openwebclient/platform/spatialDomNavigator';
import { APP_KIT_ERROR_CODE, AppKitError } from '../errors/index.ts';
import { assertNavItemsCoveredByRoutes, resolveAppRoute, type AppViewId, type BoundRoute } from '../routing/index.ts';
import type { RouteOpsSignalsSinkLike } from '../shell/index.ts';
import { createPlatformRuntime } from './createPlatformRuntime.ts';
import { mountOpenClientShell } from './mountOpenClientShell.ts';
import type {
  MediaAppBootMounted,
  MediaAppBootOptions,
  MediaAppBootServices,
  ShellUtilityStateInput,
} from './types/index.ts';

/**
 * Single-call OpenClient media SPA boot pipeline with DOM-free `services()`,
 * 1-hop `BoundRoute[]` resolution, single `getShellElements()` lookup in `mount()`,
 * and opt-in telemetry.
 */
export const createMediaAppBoot = <
  TEnv = undefined,
  TCtx = unknown,
  TView extends AppViewId = AppViewId,
  TSink extends RouteOpsSignalsSinkLike = RouteOpsSignalsSinkLike,
>(
  options: MediaAppBootOptions<TEnv, TCtx, TView, TSink>,
): SpaBootPipeline<TEnv, undefined, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>> => {
  const routeByView = new Map<TView, BoundRoute<TCtx, TView>>();
  for (const route of options.routes) {
    if (!routeByView.has(route.view)) routeByView.set(route.view, route);
  }

  return createSpaBootPipeline<TEnv, undefined, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>>({
    env: options.env,
    start: options.start,
    dispose: options.dispose,
    onPhase: options.onPhase,
    pageHideTarget: options.pageHideTarget,
    now: options.now,

    prepare: async (_ctx: BootEnvContext<TEnv>): Promise<undefined> => {
      if (options.navItems) assertNavItemsCoveredByRoutes(options.navItems, options.routes);
      await options.registerShellComponents?.();
      options.initTheme?.();
      return undefined;
    },

    services: (ctx: BootPrepareContext<TEnv, undefined>): MediaAppBootServices<TView, TSink> => {
      const eventBus = createEventBus();
      const store = createReactiveStore({ eventBus });

      const platform = createPlatformRuntime({
        eventBus,
        initialTargetId: options.getInitialTargetId?.(ctx.env),
      });
      ctx.onDispose(() => platform.dispose());

      const router = createClientRouter<TView>({
        eventBus,
        routes: options.routes.map((r) => ({ path: r.path, view: r.view })),
      });

      const telemetry = options.createTelemetry
        ? options.createTelemetry({ appName: options.appName, targetId: platform.getDeviceContext().targetId })
        : null;

      return {
        eventBus,
        store,
        router,
        telemetry,
        opsSignals: telemetry?.opsSignals ?? null,
        getDeviceContext: platform.getDeviceContext,
        getInputManager: platform.getInputManager,
        attachModalityDom: platform.attachModalityDom,
        switchDeviceTarget: platform.switchDeviceTarget,
      };
    },

    mount: (ctx: BootServicesContext<TEnv, undefined, MediaAppBootServices<TView, TSink>>): MediaAppBootMounted<TCtx, TView> => {
      if (!ctx.services) {
        throw new AppKitError(
          APP_KIT_ERROR_CODE.BOOT_SERVICES_UNINITIALIZED,
          'Media app boot services were not initialized',
        );
      }

      const targetDoc = options.getTargetDocument
        ? options.getTargetDocument(ctx.env)
        : (typeof document !== 'undefined' ? document : null);
      ctx.services.attachModalityDom(targetDoc);

      const { viewHostEl = null, mainEl = null, shellEl = null, navEl = null } = options.getShellElements(ctx.env);
      const spatialNav = shellEl ? createSpatialDomNavigator({ rootContainer: shellEl, eventBus: ctx.services.eventBus }) : null;

      const { onLeaveView, onUtilityState } = options;
      const telemetry = ctx.services.telemetry;

      const shell = mountOpenClientShell<TCtx, TView>({
        viewHostEl,
        mainEl,
        shellEl,
        navEl,
        navItems: options.navItems,
        routes: options.routes,
        getDeviceContext: ctx.services.getDeviceContext,
        opsSignals: telemetry?.opsSignals,
        getMountedCount: telemetry?.getMountedCount,
        getReclaimedCount: telemetry?.getReclaimedCount,
        onDisplaySync: options.onDisplaySync,
        onLeaveView: onLeaveView
          ? (previousView: TView, nextView: TView) => onLeaveView(previousView, nextView, ctx.env)
          : undefined,
        onUtilityState: onUtilityState
          ? (opts: ShellUtilityStateInput<TView>) => onUtilityState(opts, ctx.env)
          : undefined,
        chunkRecovery: options.chunkRecovery,
      });

      ctx.onDispose(() => shell.unmount());
      return { shell, spatialNav };
    },

    preloadRoute: async (
      ctx: BootMountContext<TEnv, undefined, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>>,
    ): Promise<void> => {
      if (!ctx.services) return;
      const current = ctx.services.router.resolveCurrent();
      const currentView = current.matched?.view;
      const matched = (currentView !== undefined ? routeByView.get(currentView) : undefined)
        ?? resolveAppRoute(options.routes, current.path).matched;
      await Promise.all([
        matched.ensureComponents?.(),
        matched.loadView(),
        options.onPreloadView?.(matched.view, ctx),
      ]);
    },
  });
};
