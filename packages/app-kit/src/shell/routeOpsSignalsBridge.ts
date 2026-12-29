/** Minimal ops-signals sink contract consumed by `createRouteOpsSignalsBridge`. */
export interface RouteOpsSignalsSinkLike {
  recordRouteView(routePath: string): void;
  recordMemorySnapshot(snapshot: {
    readonly mountedComponents: number;
    readonly reclaimedRegions: number;
  }): void;
}

/** Deduped helper recording route transitions and heap/reclaimer snapshots into `OpsSignalsClient`. */
export const createRouteOpsSignalsBridge = (options: {
  readonly opsSignals: RouteOpsSignalsSinkLike;
  readonly getMountedCount: () => number;
  readonly getReclaimedCount: () => number;
}) => {
  let lastRecordedRoute = '';

  return Object.freeze({
    recordRoute(routePath: string): boolean {
      if (!routePath || routePath === lastRecordedRoute) return false;
      lastRecordedRoute = routePath;
      options.opsSignals.recordRouteView(routePath);
      options.opsSignals.recordMemorySnapshot({
        mountedComponents: options.getMountedCount(),
        reclaimedRegions: options.getReclaimedCount(),
      });
      return true;
    },
  });
};
