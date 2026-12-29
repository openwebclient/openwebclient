import type {
  ViewportObserverLike,
  ViewportReclaimHandlers,
  ViewportReclaimer,
  ViewportReclaimerOptions,
  ViewportReclaimerStats,
} from './types.ts';

interface ObservedEntry {
  handlers: ViewportReclaimHandlers;
  state: 'pending' | 'active' | 'reclaimed';
  pendingTimer: ReturnType<typeof setTimeout> | null;
}

const cancelPending = (entry: ObservedEntry): void => {
  if (entry.pendingTimer !== null) {
    clearTimeout(entry.pendingTimer);
    entry.pendingTimer = null;
  }
};

/**
 * Coordinates a single shared `IntersectionObserver` across many media cards or catalog rails
 * so off-screen DOM trees and GPU image textures are released safely on constrained devices.
 */
export const createViewportReclaimer = (options: ViewportReclaimerOptions = {}): ViewportReclaimer => {
  const rootMargin = options.rootMargin ?? '320px 0px';
  const reclaimDelayMs = Math.max(0, options.reclaimDelayMs ?? 1200);
  const entries = new Map<Element, ObservedEntry>();
  let totalReclamations = 0;
  let totalRestorations = 0;
  let observer: ViewportObserverLike | null = null;

  const evictEntry = (target: Element, entry: ObservedEntry): void => {
    entry.pendingTimer = null;
    if (!entries.has(target) || entry.state === 'reclaimed') return;
    if (entry.handlers.isPinned?.()) return;

    entry.state = 'reclaimed';
    totalReclamations += 1;
    entry.handlers.onLeave();
  };

  const processRecord = (record: IntersectionObserverEntry): void => {
    let target = record.target;
    let entry = target ? entries.get(target) : undefined;
    if (!entry && entries.size === 1) {
      const first = entries.entries().next().value;
      if (first) [target, entry] = first;
    }

    if (!entry || !target) return;

    if (record.isIntersecting) {
      cancelPending(entry);
      if (entry.state !== 'active') {
        if (entry.state === 'reclaimed') totalRestorations += 1;
        entry.state = 'active';
        entry.handlers.onEnter();
      }
      return;
    }

    if (entry.state === 'reclaimed' || entry.pendingTimer !== null) return;
    if (reclaimDelayMs === 0) evictEntry(target, entry);
    else entry.pendingTimer = setTimeout(() => evictEntry(target, entry), reclaimDelayMs);
  };

  const handleIntersections = (records: ReadonlyArray<IntersectionObserverEntry>): void => {
    for (const record of records) processRecord(record);
  };

  const ensureObserver = (): ViewportObserverLike | null => {
    if (observer) return observer;
    if (options.observerFactory) {
      observer = options.observerFactory(handleIntersections, { rootMargin });
      return observer;
    }

    if (typeof IntersectionObserver === 'undefined') return null;
    observer = new IntersectionObserver(handleIntersections, { rootMargin });
    return observer;
  };

  const unobserve = (target: Element): void => {
    const entry = entries.get(target);
    if (!entry) return;
    cancelPending(entry);
    entries.delete(target);

    observer?.unobserve?.(target);
    if (entries.size === 0 && observer) {
      observer.disconnect();
      observer = null;
    }
  };

  const observe = (target: Element, handlers: ViewportReclaimHandlers): () => void => {
    unobserve(target);
    const activeObserver = ensureObserver();
    const entry: ObservedEntry = { handlers, state: activeObserver ? 'pending' : 'active', pendingTimer: null };
    entries.set(target, entry);

    if (!activeObserver) {
      handlers.onEnter();
      return () => unobserve(target);
    }

    activeObserver.observe(target);
    return () => unobserve(target);
  };

  const getStats = (): ViewportReclaimerStats => {
    let activeCount = 0;
    let reclaimedCount = 0;
    for (const entry of entries.values()) {
      if (entry.state === 'reclaimed') reclaimedCount += 1;
      else activeCount += 1;
    }

    return Object.freeze({
      observedCount: entries.size, activeCount, reclaimedCount, totalReclamations, totalRestorations,
    });
  };

  const destroy = (): void => {
    for (const entry of entries.values()) cancelPending(entry);
    entries.clear();
    observer?.disconnect();
    observer = null;
  };

  return Object.freeze({ observe, unobserve, getStats, destroy });
};

let sharedReclaimer: ViewportReclaimer | null = null;

/** Returns the lazily initialized page-wide `ViewportReclaimer` singleton. */
export const getDefaultViewportReclaimer = (): ViewportReclaimer => {
  if (!sharedReclaimer) sharedReclaimer = createViewportReclaimer();
  return sharedReclaimer;
};

/** Tears down and resets the shared reclaimer (primarily for deterministic test isolation). */
export const resetDefaultViewportReclaimer = (): void => {
  sharedReclaimer?.destroy();
  sharedReclaimer = null;
};
