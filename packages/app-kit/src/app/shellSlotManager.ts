import { APP_ROUTE_MANIFEST, type AppViewId, type ResolvedViewEntry } from '../routing/index.ts';

/** Options for managing `replace` and `keep-alive` route slots inside `mountOpenClientShell`. */
export interface ShellSlotManagerOptions {
  readonly viewHostEl: HTMLElement | null;
  readonly doc: Document | null;
  readonly onLeaveView?: ((previousView: AppViewId, nextView: AppViewId) => void) | undefined;
}

/** Creates a slot lifecycle manager for `keep-alive` and `replace` route views. */
export const createShellSlotManager = <TCtx>(options: ShellSlotManagerOptions) => {
  const { viewHostEl, doc, onLeaveView } = options;
  const keepAliveSlots = new Map<AppViewId, HTMLElement>();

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

  const leaveView = (
    activeView: AppViewId | null,
    nextView: AppViewId,
    activeEntry: ResolvedViewEntry<TCtx> | null,
    activeHost: HTMLElement | null,
  ): void => {
    if (!activeView || activeView === nextView) return;
    const prevPolicy = APP_ROUTE_MANIFEST[activeView].mountPolicy;

    if (prevPolicy === 'keep-alive') {
      const prevSlot = keepAliveSlots.get(activeView);
      if (prevSlot) prevSlot.hidden = true;
      return;
    }

    if (activeHost) activeEntry?.unmount?.(activeHost);
    onLeaveView?.(activeView, nextView);

    if (viewHostEl && prevPolicy === 'replace') {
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
