import { ROUTE_MOUNT_POLICY, type AppViewId, type ResolvedViewEntry, type RouteMountPolicy } from '../routing/index.ts';

/** Options for managing `replace` and `keep-alive` route slots inside `mountOpenClientShell`. */
export interface ShellSlotManagerOptions<TView extends AppViewId = AppViewId> {
  readonly viewHostEl: HTMLElement | null;
  readonly doc: Document | null;
  readonly getMountPolicy: (view: TView) => RouteMountPolicy;
  readonly onLeaveView?: ((previousView: TView, nextView: TView) => void) | undefined;
}

/** Creates a slot lifecycle manager for `keep-alive` and `replace` route views. */
export const createShellSlotManager = <TCtx, TView extends AppViewId = AppViewId>(
  options: ShellSlotManagerOptions<TView>,
) => {
  const { viewHostEl, doc, getMountPolicy, onLeaveView } = options;
  const keepAliveSlots = new Map<TView, HTMLElement>();

  const resolveSlot = (view: TView): HTMLElement | null => {
    if (!viewHostEl) return null;
    if (getMountPolicy(view) !== ROUTE_MOUNT_POLICY.KEEP_ALIVE) return viewHostEl;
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

  const leaveView = (
    activeView: TView | null,
    nextView: TView,
    activeEntry: ResolvedViewEntry<TCtx> | null,
    activeHost: HTMLElement | null,
  ): void => {
    if (!activeView || activeView === nextView) return;
    const prevPolicy = getMountPolicy(activeView);

    if (prevPolicy === ROUTE_MOUNT_POLICY.KEEP_ALIVE) {
      const prevSlot = keepAliveSlots.get(activeView);
      if (prevSlot) prevSlot.hidden = true;
      return;
    }

    if (activeHost) activeEntry?.unmount?.(activeHost);
    onLeaveView?.(activeView, nextView);

    if (viewHostEl && prevPolicy === ROUTE_MOUNT_POLICY.REPLACE) {
      for (const child of Array.from(viewHostEl.children)) {
        if (!child.hasAttribute('data-keep-alive-view')) child.remove();
      }
    }
  };

  const clear = (): void => {
    for (const slot of keepAliveSlots.values()) slot.remove();
    keepAliveSlots.clear();
  };

  return { keepAliveSlots, resolveSlot, leaveView, clear };
};
