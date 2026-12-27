import { installDebugInspector, type DebugInspectorHandle } from '#src/index.js';
import { selectPlayerState } from '../../shared/index.ts';
import type { WorkbenchDevToolsContext } from './catalogAndDevTools.ts';

/** Installs the thin redacted `globalThis.__OPENCLIENT_DEBUG__` facade for workbench debugging. */
export function mountWorkbenchDebugBridge(
  ctx: WorkbenchDevToolsContext,
  flags: Readonly<Record<string, boolean>>,
): DebugInspectorHandle {
  const allowMutations =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1';

  return installDebugInspector({
    appName: 'OpenClient Component Workbench',
    version: '0.1.30',
    getStoreState: () => ({
      route: ctx.router.getCurrent().path,
      backendFlavor: ctx.getBackendFlavor(),
      backendId: ctx.getBackendId(),
      ...(ctx.getStoreState?.() ?? ctx.getTelemetrySnapshot()),
    }),
    getPlayerState: () => ({ ...selectPlayerState(ctx.getPlayer()) }),
    getDeviceState: () => ctx.getDeviceContext(),
    getFlagsState: () => ({ ...flags }),
    allowMutations,
  });
}
