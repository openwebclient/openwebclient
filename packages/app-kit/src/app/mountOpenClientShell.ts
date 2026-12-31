import { APP_ROUTE_MANIFEST, type AppViewId, type ResolvedViewEntry } from '../routing/index.ts';
import { createRouteOpsSignalsBridge, createShellDisplayBridge, type ShellDisplayBridge } from '../shell/index.ts';
import { handleRouteLoadError } from './routeChunkRecovery.ts';
import { attachRoutePrefetch } from './routePrefetch.ts';
import { syncShellSideNavState } from './shellNavSync.ts';
import { createShellSlotManager } from './shellSlotManager.ts';
import type { MountOpenClientShellOptions, MountedOpenClientShell, ShellRouteRenderInput } from './types.ts';

/**
 * Mounts and manages a dynamic `<section id="openclient-view-host">` shell with
 * `mountPolicy` (`'replace' | 'keep-alive' | 'managed-slot'`), stale-async sequence
 * guard, atomic route commits, Display Matrix bridge, `<sbc-side-nav>` sync, and intent prefetch.
 */
export const mountOpenClientShell = <TCtx = unknown, TView extends AppViewId = AppViewId>(
  options: MountOpenClientShellOptions<TCtx, TView>,
): MountedOpenClientShell<TCtx, TView> => {
  const doc = typeof document !== 'undefined' ? document : null;
  const viewHostEl = options.viewHostEl ?? (doc ? doc.getElementById(options.viewHostId ?? 'openclient-view-host') : null);
  const mainEl = options.mainEl ?? (doc ? doc.querySelector<HTMLElement>('main') : null);

  if (options.navEl && options.navItems) options.navEl.items = [...options.navItems];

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

  const stopPrefetch = attachRoutePrefetch({
    navEl: options.navEl,
    routes: options.routes,
    viewRegistry: options.viewRegistry,
    ensureComponentsForView: options.ensureComponentsForView,
  });

  const slots = createShellSlotManager<TCtx>({ viewHostEl, doc, onLeaveView: options.onLeaveView });
  let activeView: AppViewId | null = null;
  let activeEntry: ResolvedViewEntry<TCtx> | null = null;
  let activeHost: HTMLElement | null = null;
  let renderSeq = 0;
  let loadingTimer: ReturnType<typeof setTimeout> | null = null;

  const clearLoadingState = (): void => {
    if (loadingTimer !== null) { clearTimeout(loadingTimer); loadingTimer = null; }
    mainEl?.removeAttribute?.('data-route-loading');
  };

  const applyView = (view: AppViewId, entry: ResolvedViewEntry<TCtx>, ctx: TCtx): void => {
    clearLoadingState();
    const desc = APP_ROUTE_MANIFEST[view];
    const isSameView = activeView === view;

    slots.leaveView(activeView, view, activeEntry, activeHost);
    const slot = slots.resolveSlot(view);

    mainEl?.setAttribute('data-active-view', view);
    mainEl?.setAttribute('data-layout-variant', desc.layoutVariant);
    viewHostEl?.setAttribute('data-panel', view);
    viewHostEl?.classList?.add('active');
    displayBridge?.applyCurrent();

    activeView = view;
    activeEntry = entry;
    activeHost = slot;
    if (!slot) return;

    if (isSameView && entry.update) void entry.update(slot, ctx);
    else void entry.mount(slot, ctx);
  };

  const renderRoute = async (input: ShellRouteRenderInput<TCtx, TView>): Promise<void> => {
    const seq = ++renderSeq;
    syncShellSideNavState(options.navEl, options.routes, input, options.onUtilityState);
    opsBridge?.recordRoute(input.route);

    const cached = options.viewRegistry.getCached(input.view);
    const loaded = options.areComponentsLoadedForView ? options.areComponentsLoadedForView(input.view) : true;
    if (cached && loaded) { applyView(input.view, cached, input.ctx); return; }

    clearLoadingState();
    loadingTimer = setTimeout(() => { if (seq === renderSeq) mainEl?.setAttribute('data-route-loading', 'true'); }, 120);

    try {
      const [, entry] = await Promise.all([
        options.ensureComponentsForView ? options.ensureComponentsForView(input.view) : Promise.resolve(),
        options.viewRegistry.load(input.view),
      ]);
      if (seq !== renderSeq) return;
      applyView(input.view, entry, input.ctx);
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
