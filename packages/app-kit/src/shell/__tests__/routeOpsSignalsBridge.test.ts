import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createRouteOpsSignalsBridge } from '../routeOpsSignalsBridge.ts';

describe('app-kit/shell/routeOpsSignalsBridge', () => {
  it('records unique route changes with component & reclaimed memory telemetry', () => {
    const routes: string[] = [];
    const mem: Array<{ mountedComponents: number; reclaimedRegions: number }> = [];
    const bridge = createRouteOpsSignalsBridge({
      opsSignals: {
        recordRouteView: (r) => routes.push(r),
        recordMemorySnapshot: (m) => mem.push(m),
      },
      getMountedCount: () => 5,
      getReclaimedCount: () => 2,
    });

    assert.equal(bridge.recordRoute('/home'), true);
    assert.equal(bridge.recordRoute('/home'), false);
    assert.equal(bridge.recordRoute('/player'), true);
    assert.deepEqual(routes, ['/home', '/player']);
    assert.equal(mem.length, 2);
  });
});
