import { APP_ROUTE_MANIFEST, type AppViewId, type ResolvedViewEntry } from '../routing/index.ts';
import { createRouteOpsSignalsBridge, createShellDisplayBridge, type ShellDisplayBridge } from '../shell/index.ts';
import { handleRouteLoadError } from './routeChunkRecovery.ts';
import { syncShellSideNavState } from './shellNavSync.ts';
import type { MountOpenClientShellOptions, MountedOpenClientShell, ShellRouteRenderInput } from './types.ts';

/**
 * Mounts and manages a dynamic `<section id="openclient-view-host">` shell with
 * `mountPolicy` (`'replace' | 'keep-alive' | 'managed-slot'`), stale-async sequence
 * guard, Display Matrix bridge, `<sbc-side-nav>` sync, and `opsSignals` recording.
 */
export const mountOpenClientShell = <TCtx = unknown>(
  options: MountOpenClientShellOptions<TCtx>,
): MountedOpenClientShell<TCtx> => {
  const doc = typeof document !== 'undefined' ? document : null;
  const viewHostEl = options.viewHostEl ?? (doc ? doc.getElementById(options.viewHostId ?? 'openclient-view-host') : null);
  const mainEl = options.mainEl ?? (doc ? doc.querySelector<HTMLElement>('main') : null);

  if (options.navEl && options.navItems) options.navEl.items = [...options.navItems];

  let displayBridge: ShellDisplayBridge | null = null;
  if (options.getDeviceContext) {
    displayBridge = createShellDisplayBridge({
      shellEl: options.shellEl ?? null,
      navEl: options.navEl ?? null,
      getDeviceContext: options.getDeviceContext,
      onSync: () => { if (displayBridge) options.onDisplaySync?.(displayBridge.controller.getLayout()); },
    });
  }

  const opsBridge = options.opsSignals
    ? createRouteOpsSignalsBridge({
        opsSignals: options.opsSignals,
        getMountedCount: options.getMountedCount ?? (() => 0),
        getReclaimedCount: options.getReclaimedCount ?? (() => 0),
      })
    : null;

  const keepAliveSlots = new Map<AppViewId, HTMLElement>();
  let activeView: AppViewId | null = null;
  let activeEntry: ResolvedViewEntry<TCtx> | null = null;
  let activeHost: HTMLElement | null = null;
  let renderSeq = 0;

  const resolveSlot = (view: AppViewId): HTMLElement | null => {
    if (!viewHostEl) return null;
    if (APP_ROUTE_MANIFEST[view].mountPolicy !== 'keep-alive') return viewHostEl;
    let slot = keepAliveSlots.get(view);

    if (!slot && doc) {
      slot = doc.createElement('div');
      slot.dataset['keepAliveView'] = view;
      viewHostEl.appendChild(slot);
      keepAliveSlots.set(view, slot);
    }
    if (slot) slot.hidden = false;
    return slot ?? viewHostEl;
  };

  const leavePreviousView = (nextView: AppViewId): void => {
    if (!activeView || activeView === nextView) return;
    const prevPolicy = APP_ROUTE_MANIFEST[activeView].mountPolicy;

    if (prevPolicy === 'keep-alive') {
      const prevSlot = keepAliveSlots.get(activeView);
      if (prevSlot) prevSlot.hidden = true;
      return;
    }

    if (activeHost) activeEntry?.unmount?.(activeHost);
    options.onLeaveView?.(activeView, nextView);

    if (viewHostEl && prevPolicy === 'replace') {
      for (const child of Array.from(viewHostEl.children)) {
        if (!child.hasAttribute('data-keep-alive-view')) child.remove();
      }
    }
  };

  const applyView = (view: AppViewId, entry: ResolvedViewEntry<TCtx>, ctx: TCtx): void => {
    const isSameView = activeView === view;
    leavePreviousView(view);
    const slot = resolveSlot(view);

    activeView = view;
    activeEntry = entry;
    activeHost = slot;
    if (!slot) return;

    if (isSameView && entry.update) void entry.update(slot, ctx);
    else void entry.mount(slot, ctx);
  };

  const renderRoute = async (input: ShellRouteRenderInput<TCtx>): Promise<void> => {
    const seq = ++renderSeq;
    const desc = APP_ROUTE_MANIFEST[input.view];

    mainEl?.setAttribute('data-active-view', input.view);
    mainEl?.setAttribute('data-layout-variant', desc.layoutVariant);
    viewHostEl?.setAttribute('data-panel', input.view);
    viewHostEl?.classList?.add('active');

    displayBridge?.applyCurrent();
    syncShellSideNavState(options.navEl, options.routes, input, options.onUtilityState);
    opsBridge?.recordRoute(input.route);

    const cached = options.viewRegistry.getCached(input.view);
    const loaded = options.areComponentsLoadedForView ? options.areComponentsLoadedForView(input.view) : true;
    if (cached && loaded) {
      applyView(input.view, cached, input.ctx);
      return;
    }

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
      handleRouteLoadError({ err, route: input.route, chunkRecovery: options.chunkRecovery, clearActiveView, viewHostEl, doc, onRetry: () => { void renderRoute(input); }, keepAliveSlots });
    }
  };

  const unmount = (): void => {
    renderSeq += 1;
    if (activeHost) activeEntry?.unmount?.(activeHost);
    for (const slot of keepAliveSlots.values()) slot.remove();

    keepAliveSlots.clear();
    activeView = null;
    activeEntry = null;
    activeHost = null;
    displayBridge?.disconnect();
  };

  return { viewHostEl, displayBridge, renderRoute, getActiveView: () => activeView, unmount };
};
