import type {
  ViewportIntersectionRecordLike,
  ViewportReclaimHandlers,
  ViewportReclaimerOptions,
  ViewportTargetLike,
} from './types.ts';

/** Internal observer adapter normalizing native `IntersectionObserver` and test doubles. */
export interface ObserverAdapter {
  observe(target: ViewportTargetLike): void;
  unobserve(target: ViewportTargetLike): void;
  disconnect(): void;
}

/** Per-element observation state tracked by `createViewportReclaimer`. */
export interface ObservedEntry {
  handlers: ViewportReclaimHandlers;
  state: 'pending' | 'active' | 'reclaimed';
  pendingTimer: ReturnType<typeof setTimeout> | null;
}

export const cancelPendingReclaim = (entry: ObservedEntry): void => {
  if (entry.pendingTimer !== null) {
    clearTimeout(entry.pendingTimer);
    entry.pendingTimer = null;
  }
};

export const createObserverAdapter = (
  options: ViewportReclaimerOptions,
  rootMargin: string,
  onIntersections: (records: ReadonlyArray<ViewportIntersectionRecordLike>) => void,
): ObserverAdapter | null => {
  if (options.observerFactory) {
    return options.observerFactory(onIntersections, { rootMargin });
  }

  if (typeof IntersectionObserver === 'undefined') return null;

  const nativeObserver = new IntersectionObserver(onIntersections, { rootMargin });
  return {
    observe: (target) => {
      if (typeof Element !== 'undefined' && target instanceof Element) nativeObserver.observe(target);
    },
    unobserve: (target) => {
      if (typeof Element !== 'undefined' && target instanceof Element) nativeObserver.unobserve(target);
    },
    disconnect: () => nativeObserver.disconnect(),
  };
};
