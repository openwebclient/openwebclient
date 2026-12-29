import {
  SHELL_BRIDGE_LAYOUT_MODE_OPTIONS,
  applyShellDisplayLayout,
  createShellDisplayBridge,
  resolveSideNavBinding,
} from '@openwebclient/app-kit/shell/display';
import type { ShellDisplayBridge } from '@openwebclient/app-kit/shell';
import type {
  DevToolsOptionItem,
  DeviceContext,
  ResolvedDisplayLayout,
  SbcSideNav,
} from '#src/index.js';

/** Selectable Display Matrix modes surfaced inside the Workbench DevTools drawer. */
export const WORKBENCH_LAYOUT_MODE_OPTIONS: ReadonlyArray<DevToolsOptionItem> = SHELL_BRIDGE_LAYOUT_MODE_OPTIONS;

/** High-level Workbench layout bridge managing container observation, nav chrome, and DevTools controls. */
export type WorkbenchDisplayBridge = ShellDisplayBridge;

export { resolveSideNavBinding };

/** Projects a resolved Display Matrix layout onto `<sbc-side-nav>` and optional scale-dogfood container sizing. */
export const applyWorkbenchDisplayLayout = (
  shellEl: HTMLElement | null,
  navEl: SbcSideNav | null,
  layout: Pick<ResolvedDisplayLayout, 'navChrome' | 'strictBinding' | 'overrideSource' | 'isOverridden' | 'containerWidth'>,
): void => {
  applyShellDisplayLayout(shellEl, navEl, layout);
};

/** Creates the live Workbench Display Matrix bridge bound to `.shell` and `<sbc-side-nav>`. */
export const createWorkbenchDisplayBridge = (opts: {
  shellEl: HTMLElement | null;
  navEl: SbcSideNav | null;
  getDeviceContext: () => DeviceContext;
  onSync: () => void;
}): WorkbenchDisplayBridge => {
  return createShellDisplayBridge(opts);
};
