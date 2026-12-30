import {
  bindContainerDisplayMatrix,
  resolveSideNavBinding,
  SHELL_LAYOUT_MODE_OPTIONS,
  syncShellDisplayLayout,
  type DevToolsOptionItem,
  type DisplayLayoutMode,
  type ResolvedDisplayLayout,
  type ShellContainerElementLike,
} from '@openwebclient/ui-chrome';
import type { SbcSideNav } from '@openwebclient/ui-kit';
import type { ShellDisplayBridge, ShellDisplayBridgeOptions } from './types.ts';

/** Selectable Display Matrix modes surfaced inside shared DevTools overlays. */
export const SHELL_BRIDGE_LAYOUT_MODE_OPTIONS: ReadonlyArray<DevToolsOptionItem> = SHELL_LAYOUT_MODE_OPTIONS;

export { resolveSideNavBinding };

/** Projects a resolved Display Matrix layout onto `<sbc-side-nav>` and shell container preview bounds. */
export const applyShellDisplayLayout = (
  shellEl: ShellContainerElementLike | null,
  navEl: (Pick<SbcSideNav, 'layout' | 'collapsible'> & Partial<Pick<HTMLElement, 'setAttribute'>>) | null,
  layout: Pick<ResolvedDisplayLayout, 'navChrome' | 'strictBinding' | 'overrideSource' | 'isOverridden' | 'containerWidth'>,
): void => {
  syncShellDisplayLayout(shellEl, navEl, layout);
};

const isDisplayLayoutMode = (mode: string): mode is DisplayLayoutMode =>
  SHELL_BRIDGE_LAYOUT_MODE_OPTIONS.some((o) => o.id !== 'auto' && o.id === mode);

const normalizeOverrideMode = (mode: string): DisplayLayoutMode | null =>
  isDisplayLayoutMode(mode) ? mode : null;

/** Creates a live responsive Display Matrix bridge bound to a shell host and `<sbc-side-nav>`. */
export const createShellDisplayBridge = (opts: ShellDisplayBridgeOptions): ShellDisplayBridge => {
  let selectedOverride: DisplayLayoutMode | 'auto' = 'auto';
  const querySearch = opts.querySearch ?? (typeof window !== 'undefined' ? window.location.search : '');

  const hostTarget = opts.shellEl ?? (typeof document !== 'undefined' ? document.documentElement : {});
  const controller = bindContainerDisplayMatrix(hostTarget, opts.getDeviceContext, {
    querySearch,
    onChange: (layout) => {
      applyShellDisplayLayout(opts.shellEl, opts.navEl, layout);
      opts.onSync();
    },
  });

  return {
    controller,
    applyCurrent: () => {
      const layout = controller.getLayout();
      applyShellDisplayLayout(opts.shellEl, opts.navEl, layout);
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
        modeOptions: SHELL_BRIDGE_LAYOUT_MODE_OPTIONS,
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
      applyShellDisplayLayout(opts.shellEl, opts.navEl, controller.getLayout());
    },
    setDeviceContext: (device) => { controller.setDeviceContext(device); },
    disconnect: () => controller.disconnect(),
  };
};
