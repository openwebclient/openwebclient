import {
  bindContainerDisplayMatrix,
  resolveSideNavBinding,
  SHELL_LAYOUT_MODE_OPTIONS,
  syncShellDisplayLayout,
  type ContainerDisplayMatrixController,
  type DevToolsLayoutControl,
  type DevToolsOptionItem,
  type DeviceContext,
  type DisplayLayoutMode,
  type ResolvedDisplayLayout,
  type SbcSideNav,
} from '#src/index.js';

/** Selectable Display Matrix modes surfaced inside the Workbench DevTools drawer. */
export const WORKBENCH_LAYOUT_MODE_OPTIONS: ReadonlyArray<DevToolsOptionItem> = SHELL_LAYOUT_MODE_OPTIONS;

/** High-level Workbench layout bridge managing container observation, nav chrome, and DevTools controls. */
export interface WorkbenchDisplayBridge {
  readonly controller: ContainerDisplayMatrixController;
  applyCurrent(): ResolvedDisplayLayout;
  getLayoutControl(): DevToolsLayoutControl;
  toggleStrict(enabled: boolean): void;
  selectMode(mode: string): void;
  selectScale(scale01: number): void;
  setDeviceContext(device: DeviceContext): void;
  disconnect(): void;
}

export { resolveSideNavBinding };

/** Projects a resolved Display Matrix layout onto `<sbc-side-nav>` and optional scale-dogfood container sizing. */
export function applyWorkbenchDisplayLayout(
  shellEl: HTMLElement | null,
  navEl: SbcSideNav | null,
  layout: ResolvedDisplayLayout,
): void {
  syncShellDisplayLayout(shellEl, navEl, layout);
}

function normalizeOverrideMode(mode: string): DisplayLayoutMode | null {
  if (!WORKBENCH_LAYOUT_MODE_OPTIONS.some((o) => o.id !== 'auto' && o.id === mode)) return null;
  const holder: object = { m: mode };
  return Reflect.get(holder, 'm');
}

/** Creates the live Workbench Display Matrix bridge bound to `.shell` and `<sbc-side-nav>`. */
export function createWorkbenchDisplayBridge(opts: {
  shellEl: HTMLElement | null;
  navEl: SbcSideNav | null;
  getDeviceContext: () => DeviceContext;
  onSync: () => void;
}): WorkbenchDisplayBridge {
  let selectedOverride: DisplayLayoutMode | 'auto' = 'auto';

  const controller = bindContainerDisplayMatrix(opts.shellEl ?? document.documentElement, opts.getDeviceContext, {
    querySearch: window.location.search,
    onChange: (layout) => {
      applyWorkbenchDisplayLayout(opts.shellEl, opts.navEl, layout);
      opts.onSync();
    },
  });

  return {
    controller,
    applyCurrent: () => {
      const layout = controller.getLayout();
      applyWorkbenchDisplayLayout(opts.shellEl, opts.navEl, layout);
      return layout;
    },
    getLayoutControl: () => {
      const layout = controller.getLayout();
      return {
        activeMode: layout.mode,
        navChrome: layout.navChrome,
        strictBinding: layout.strictBinding,
        isOverridden: layout.isOverridden,
        overrideMode: layout.strictBinding ? 'auto' : selectedOverride,
        scale01: layout.scale01,
        containerWidth: layout.containerWidth,
        containerHeight: layout.containerHeight,
        modeOptions: WORKBENCH_LAYOUT_MODE_OPTIONS,
      };
    },
    toggleStrict: (enabled) => {
      if (enabled) { selectedOverride = 'auto'; controller.setOverrideMode(null); controller.setOverrideScale(null); }
      controller.setStrictBinding(enabled);
    },
    selectMode: (mode) => {
      const parsed = mode === 'auto' ? null : normalizeOverrideMode(mode);
      selectedOverride = parsed ?? 'auto';
      if (!parsed) { controller.setOverrideMode(null); controller.setOverrideScale(null); controller.setStrictBinding(true); }
      else controller.setOverrideMode(parsed);
    },
    selectScale: (scale01) => {
      selectedOverride = 'auto';
      controller.setOverrideScale(scale01);
      applyWorkbenchDisplayLayout(opts.shellEl, opts.navEl, controller.getLayout());
    },
    setDeviceContext: (device) => { controller.setDeviceContext(device); },
    disconnect: () => controller.disconnect(),
  };
}
