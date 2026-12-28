/** Callbacks invoked when an observed element enters or leaves the active viewport band. */
export interface ViewportReclaimHandlers {
  onEnter: () => void;
  onLeave: () => void;
  /** Return `true` to block reclamation (e.g. while D-pad/keyboard focus is inside the element). */
  isPinned?: () => boolean;
}

/** Minimal observer interface enabling deterministic unit tests and browser `IntersectionObserver` DI. */
export interface ViewportObserverLike {
  observe(target: Element): void;
  unobserve(target: Element): void;
  disconnect(): void;
}

/** Configuration for `createViewportReclaimer` hysteresis margin and eviction delay. */
export interface ViewportReclaimerOptions {
  /** Hysteresis band around the viewport preventing thrashing on micro-scrolls (default `'320px 0px'`). */
  rootMargin?: string;
  /** Delay before evicting an off-screen element so fast scroll reversals cancel cleanly (default `1200`). */
  reclaimDelayMs?: number;
  observerFactory?: (
    callback: IntersectionObserverCallback,
    options: IntersectionObserverInit,
  ) => ViewportObserverLike;
}

/** Live diagnostic counters exposed for telemetry and developer tooling. */
export interface ViewportReclaimerStats {
  readonly observedCount: number;
  readonly activeCount: number;
  readonly reclaimedCount: number;
  readonly totalReclamations: number;
  readonly totalRestorations: number;
}

/** Shared viewport coordinator that dehydrates off-screen heavy UI elements without CLS or focus loss. */
export interface ViewportReclaimer {
  observe(target: Element, handlers: ViewportReclaimHandlers): () => void;
  unobserve(target: Element): void;
  getStats(): ViewportReclaimerStats;
  destroy(): void;
}
