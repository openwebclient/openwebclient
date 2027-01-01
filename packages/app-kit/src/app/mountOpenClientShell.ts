import { APP_KIT_ERROR_CODE, AppKitError } from '../errors/index.ts';
import { ROUTE_MOUNT_POLICY, type AppViewId, type BoundRoute, type ViewLifecycleModule } from '../routing/index.ts';
import { createRouteOpsSignalsBridge, createShellDisplayBridge, type ShellDisplayBridge } from '../shell/index.ts';
import { handleRouteLoadError } from './routeChunkRecovery.ts';
import { attachRoutePrefetch } from './routePrefetch.ts';
import { syncShellSideNavState } from './shellNavSync.ts';
import { createShellSlotManager } from './shellSlotManager.ts';
import type { MountOpenClientShellOptions, MountedOpenClientShell, ShellRouteRenderInput } from './types/index.ts';

/**
 * Mounts and manages a dynamic `<section id="openclient-view-host">` shell with
 * 1-hop `BoundRoute[]` resolution, `mountPolicy`, stale-async sequence guard,
 * atomic post-`await` `RFC-005 §4.7` route commits, Display Matrix bridge,
 * `<sbc-side-nav>` sync, and intent prefetch.
 */
export const mountOpenClientShell = <TCtx = unknown, TView extends AppViewId = AppViewId>(
  options: MountOpenClientShellOptions<TCtx, TView>,
): MountedOpenClientShell<TCtx, TView> => {
  const doc = typeof document !== 'undefined' ? document : null;
  const viewHostEl = options.viewHostEl ?? (doc ? doc.getElementById(options.viewHostId ?? 'openclient-view-host') : null);
  const mainEl = options.mainEl ?? (doc ? doc.querySelector<HTMLElement>('main') : null);

  if (options.navEl && options.navItems) options.navEl.items = [...options.navItems];

  const routeByView = new Map<TView, BoundRoute<TCtx, TView>>();
  for (const route of options.routes) {
    if (!routeByView.has(route.view)) routeByView.set(route.view, route);
  }

  const displayBridge: ShellDisplayBridge | null = options.getDeviceContext
    ? createShellDisplayBridge({
        shellEl: options.shellEl ?? null,
        navEl: options.navEl ?? null,
        getDeviceContext: options.getDeviceContext,
        onSync: () => { if (displayBridge) options.onDisplaySync?.(displayBridge.controller.getLayout()); },
      })
    : null;

  const opsBridge = options.opsSignals
    ? createRouteOpsSignalsBridge({
        opsSignals: options.opsSignals,
        getMountedCount: options.getMountedCount ?? (() => 0),
        getReclaimedCount: options.getReclaimedCount ?? (() => 0),
      })
    : null;

  const stopPrefetch = attachRoutePrefetch({ navEl: options.navEl, routes: options.routes });

  const slots = createShellSlotManager<TCtx, TView>({
    viewHostEl,
    doc,
    getMountPolicy: (view) => routeByView.get(view)?.mountPolicy ?? ROUTE_MOUNT_POLICY.REPLACE,
    onLeaveView: options.onLeaveView,
  });

  let activeView: TView | null = null;
  let activeEntry: ViewLifecycleModule<TCtx> | null = null;
  let activeHost: HTMLElement | null = null;
  let renderSeq = 0;
  let loadingTimer: ReturnType<typeof setTimeout> | null = null;

  const clearLoadingState = (): void => {
    if (loadingTimer !== null) { clearTimeout(loadingTimer); loadingTimer = null; }
    mainEl?.removeAttribute?.('data-route-loading');
  };

  const applyView = (bound: BoundRoute<TCtx, TView>, entry: ViewLifecycleModule<TCtx>, ctx: TCtx): void => {
    clearLoadingState();
    const isSameView = activeView === bound.view;

    slots.leaveView(activeView, bound.view, activeEntry, activeHost);
    const slot = slots.resolveSlot(bound.view);

    mainEl?.setAttribute('data-active-view', bound.view);
    mainEl?.setAttribute('data-layout-variant', bound.layoutVariant);
    viewHostEl?.setAttribute('data-panel', bound.view);
    viewHostEl?.classList?.add('active');
    displayBridge?.applyCurrent();

    activeView = bound.view;
    activeEntry = entry;
    activeHost = slot;
    if (!slot) return;

    if (isSameView && entry.update) void entry.update(slot, ctx);
    else void entry.mount(slot, ctx);
  };

  const renderRoute = async (input: ShellRouteRenderInput<TCtx, TView>): Promise<void> => {
    const bound = routeByView.get(input.view);
    if (!bound) {
      throw new AppKitError(
        APP_KIT_ERROR_CODE.UNKNOWN_ROUTE_VIEW,
        `Unknown route view "${input.view}"`,
      );
    }

    const seq = ++renderSeq;
    syncShellSideNavState<TCtx, TView>(options.navEl, options.routes, input, options.onUtilityState);
    opsBridge?.recordRoute(input.route);

    const cached = bound.getCachedView?.() ?? null;
    const loaded = bound.areComponentsLoaded ? bound.areComponentsLoaded() : true;
    if (cached && loaded) { applyView(bound, cached, input.ctx); return; }

    clearLoadingState();
    loadingTimer = setTimeout(() => { if (seq === renderSeq) mainEl?.setAttribute('data-route-loading', 'true'); }, 120);

    try {
      const [, entry] = await Promise.all([
        bound.ensureComponents ? bound.ensureComponents() : Promise.resolve(),
        bound.loadView(),
      ]);
      if (seq !== renderSeq) return;
      applyView(bound, entry, input.ctx);
    } catch (err: unknown) {
      if (seq !== renderSeq) return;
      const clearActiveView = (): void => {
        if (activeHost) activeEntry?.unmount?.(activeHost);
        activeView = null;
        activeEntry = null;
        activeHost = null;
      };
      handleRouteLoadError({ err, route: input.route, chunkRecovery: options.chunkRecovery, clearActiveView, viewHostEl, doc, onRetry: () => { void renderRoute(input); }, keepAliveSlots: slots.keepAliveSlots });
    } finally {
      if (seq === renderSeq) clearLoadingState();
    }
  };

  const unmount = (): void => {
    renderSeq += 1;
    clearLoadingState();
    stopPrefetch?.();
    if (activeHost) activeEntry?.unmount?.(activeHost);

    slots.clear();
    activeView = null;
    activeEntry = null;
    activeHost = null;
    displayBridge?.disconnect();
  };

  return { viewHostEl, displayBridge, renderRoute, getActiveView: () => activeView, unmount };
};
