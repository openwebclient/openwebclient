import { COMPONENT_GROUP_MAP } from '#src/components/lazyRegistry.js';
import { mountAppDevTools, type AppDevToolsHandle } from '@openwebclient/app-kit/devtools';
import type { WorkbenchDevToolsContext } from './types.ts';

export type { WorkbenchDevToolsContext } from './types.ts';

/** Wires the production-blended `sbc-devtools-overlay` (Theme, Target, Source, Flags, Telemetry) and automation bridge. */
export const mountWorkbenchDevTools = (ctx: WorkbenchDevToolsContext): AppDevToolsHandle => {
  return mountAppDevTools({
    ...ctx,
    appName: 'OpenClient Component Workbench',
    version: '0.1.30',
    registeredComponentsCount: Object.keys(COMPONENT_GROUP_MAP).length,
  });
};
