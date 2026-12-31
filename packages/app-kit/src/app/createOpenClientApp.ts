import { ALL_ROUTE_SLICES, compileRoutes, isAppViewId, resolveAppRoute, type AppViewId } from '../routing/index.ts';
import { mountOpenClientShell } from './mountOpenClientShell.ts';
import { createStandardShellEventBinder } from './standardShellEventBinder.ts';
import type { OpenClientAppHandle, OpenClientAppOptions } from './types.ts';

/**
 * Turnkey OpenClient SPA bootstrapper wiring `mountOpenClientShell`,
 * `createStandardShellEventBinder`, and `router.subscribe(...)`.
 */
export const createOpenClientApp = <TCtx = unknown>(
  options: OpenClientAppOptions<TCtx>,
): OpenClientAppHandle<TCtx> => {
  const shell = mountOpenClientShell(options);
  const routes = options.routes ?? compileRoutes(ALL_ROUTE_SLICES);

  const resolveViewForPath = (path: string, matchedView?: string): AppViewId => {
    if (isAppViewId(matchedView)) return matchedView;
    if (options.resolveView) return options.resolveView(path);
    const resolved = resolveAppRoute(routes, path).matched.view;
    return isAppViewId(resolved) ? resolved : 'home';
  };

  const renderCurrent = async (path: string, params: Readonly<Record<string, string>>, matchedView?: string): Promise<void> => {
    const view = resolveViewForPath(path, matchedView);
    await options.onRouteChange?.(view, path);
    const ctx = options.createViewContext({ view, path, params });
    await shell.renderRoute({
      view,
      route: path,
      ctx,
      isLivePlayback: options.isLivePlayback?.() ?? false,
    });
  };

  const binderHandle = options.eventBinder
    ? createStandardShellEventBinder({
        ...options.eventBinder,
        router: options.router,
        onPageHide: () => {
          options.eventBinder?.onPageHide?.();
          dispose();
        },
      })
    : null;

  let unsubscribeRouter: (() => void) | null = null;

  const start = async (): Promise<void> => {
    const initial = options.router.resolveCurrent();
    const initialView = resolveViewForPath(initial.path, initial.matched?.view);

    await Promise.all([
      options.ensureComponentsForView ? options.ensureComponentsForView(initialView) : Promise.resolve(),
      options.viewRegistry.load(initialView),
    ]);

    options.router.start();
    unsubscribeRouter = options.router.subscribe((route) => {
      void renderCurrent(route.path, route.params, route.matched?.view);
    });

    const current = options.router.getCurrent();
    await renderCurrent(current.path, current.params, current.matched?.view);
  };

  const dispose = (): void => {
    unsubscribeRouter?.();
    unsubscribeRouter = null;
    binderHandle?.unbind();
    shell.unmount();
  };

  return {
    shell,
    router: options.router,
    start,
    dispose,
  };
};
