import {
  composePrepareSteps,
  createRouteViewIndex,
  createSpaBootPipeline,
  pickBootPassthroughOptions,
  preloadInitialRoute,
  resolveTargetDocument,
  type SpaBootPipeline,
} from '@build-once-spa/app-boot';
import { createClientRouter } from '@build-once-spa/client-router';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createReactiveStore } from '@openwebclient/core/store/index';
import { createSpatialDomNavigator } from '@openwebclient/platform/spatialDomNavigator';
import { assertNavItemsCoveredByRoutes, resolveAppRoute, type AppViewId, type BoundRoute } from '../routing/index.ts';
import type { RouteOpsSignalsSinkLike } from '../shell/index.ts';
import { createPlatformRuntime } from './createPlatformRuntime.ts';
import { mountOpenClientShell } from './mountOpenClientShell.ts';
import type { MediaAppBootMounted, MediaAppBootOptions, MediaAppBootServices } from './types/index.ts';

type BaseServices = MediaAppBootServices<AppViewId, RouteOpsSignalsSinkLike>;
type BaseMounted = MediaAppBootMounted<unknown, AppViewId>;

/**
 * Single-call OpenClient media SPA boot pipeline with DOM-free `services()`,
 * 1-hop `BoundRoute[]` resolution, single `getShellElements()` lookup in `mount()`,
 * and opt-in telemetry.
 *
 * @example
 * ```ts
 * const boot = createMediaAppBoot({
 *   appName: 'my-media-app',
 *   routes,
 *   getShellElements: () => ({ viewHostEl: document.querySelector('#view') }),
 * });
 * await boot.boot();
 * ```
 */
export function createMediaAppBoot<
  TEnv = undefined,
  TCtx = unknown,
  TView extends AppViewId = AppViewId,
  TSink extends RouteOpsSignalsSinkLike = RouteOpsSignalsSinkLike,
>(
  options: MediaAppBootOptions<TEnv, TCtx, TView, TSink>,
): SpaBootPipeline<TEnv, void, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>>;
export function createMediaAppBoot(
  options: MediaAppBootOptions<unknown, unknown, AppViewId, RouteOpsSignalsSinkLike>,
): SpaBootPipeline<unknown, void, BaseServices, BaseMounted> {
  const { routes, navItems, onLeaveView, onUtilityState, onPreloadView } = options;
  const routeIndex = createRouteViewIndex<AppViewId, BoundRoute<unknown, AppViewId>>(routes);

  return createSpaBootPipeline<unknown, void, BaseServices, BaseMounted>({
    ...pickBootPassthroughOptions<unknown, void, BaseServices, BaseMounted>(options),

    prepare: composePrepareSteps(
      navItems ? () => assertNavItemsCoveredByRoutes(navItems, routes) : undefined,
      options.registerShellComponents,
      options.initTheme,
    ),

    services: (ctx): BaseServices => {
      const eventBus = createEventBus();
      const store = createReactiveStore({ eventBus });
      const platform = ctx.track(createPlatformRuntime({
        eventBus,
        initialTargetId: options.getInitialTargetId?.(ctx.env),
      }));

      const router = createClientRouter<AppViewId>({
        eventBus,
        routes: routes.map((r) => ({ path: r.path, view: r.view })),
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

    mount: (ctx): BaseMounted => {
      ctx.services.attachModalityDom(resolveTargetDocument(options.getTargetDocument, ctx.env));

      const { viewHostEl = null, mainEl = null, shellEl = null, navEl = null } = options.getShellElements(ctx.env);
      const spatialNav = shellEl ? createSpatialDomNavigator({ rootContainer: shellEl, eventBus: ctx.services.eventBus }) : null;
      const { telemetry } = ctx.services;

      const shell = ctx.track(mountOpenClientShell<unknown, AppViewId>({
        viewHostEl,
        mainEl,
        shellEl,
        navEl,
        navItems,
        routes,
        getDeviceContext: ctx.services.getDeviceContext,
        opsSignals: telemetry?.opsSignals,
        getMountedCount: telemetry?.getMountedCount,
        getReclaimedCount: telemetry?.getReclaimedCount,
        onDisplaySync: options.onDisplaySync,
        onLeaveView: onLeaveView ? (prev, next) => onLeaveView(prev, next, ctx.env) : undefined,
        onUtilityState: onUtilityState ? (opts) => onUtilityState(opts, ctx.env) : undefined,
        chunkRecovery: options.chunkRecovery,
      }));

      return { shell, spatialNav };
    },

    preloadRoute: async (ctx): Promise<void> => {
      await preloadInitialRoute<AppViewId, BoundRoute<unknown, AppViewId>>({
        routes,
        routeIndex,
        router: {
          resolveCurrent: () => {
            const { path, matched } = ctx.services.router.resolveCurrent();
            return { path, matched: matched?.view !== undefined ? { view: matched.view } : null };
          },
        },
        resolveFallback: (path) => resolveAppRoute(routes, path).matched,
        preload: async (route) => {
          await Promise.all([route.ensureComponents?.(), route.loadView()]);
        },
        onPreload: onPreloadView ? async (route) => { await onPreloadView(route.view, ctx); } : undefined,
      });
    },
  });
}
