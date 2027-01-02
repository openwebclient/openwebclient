import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { DeviceContext, InputManager, SpatialDomNavigator } from '@openwebclient/platform';
import { getComponentMemoryStats } from '@openwebclient/ui-kit/dom-utils';
import { applyDeviceTargetPresentation, applyTheme } from '@openwebclient/ui-tokens';
import { syncPresetFavicon } from '../../shared/themeFavicon.ts';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { SbcDevToolsOverlay } from '@openwebclient/ui-chrome';
import { STORE_ACTIONS, getDefaultViewportReclaimer } from '@openwebclient/core';
import type { OpsSignalsClient } from '@openwebclient/core';
import type { ShellDisplayBridge } from '@openwebclient/app-kit/shell';
import { WORKBENCH_DEFAULTS, selectStoreSnapshot, type WorkbenchBackendSnapshot, type WorkbenchLayoutMode } from '../../shared/index.ts';

/** Dependencies for lazy-loading and syncing the Workbench DevTools overlay. */
export interface LazyDevToolsDeps {
  readonly overlayEl: SbcDevToolsOverlay | null;
  readonly getDeviceContext: () => DeviceContext;
  readonly getInputManager: () => InputManager;
  readonly getPlayer: () => PlaybackEngine;
  readonly store: ReactiveStore<ClientState>;
  readonly getActiveBackend: () => WorkbenchBackendSnapshot | null;
  readonly getServerSummary: () => string;
  readonly getPendingBackendFlavor: () => string | null;
  readonly displayBridge: ShellDisplayBridge;
  readonly opsSignals: OpsSignalsClient;
  readonly applyBackendFlavor: (flavor: string, persist?: boolean) => Promise<void>;
  readonly switchDeviceTarget: (targetId: string) => void;
  readonly toggleStrictLayout: (enabled: boolean) => void;
  readonly selectLayoutMode: (mode: WorkbenchLayoutMode) => void;
  readonly selectLayoutScale: (scale01: number) => void;
  readonly spatialNav: SpatialDomNavigator;
  readonly router: ClientRouter;
  readonly eventBus: EventBus;
  readonly renderState: () => void;
}

/** Lazy DevTools controller surface consumed by Workbench boot and key handlers. */
export interface LazyDevToolsHandle {
  sync: () => void;
  isOpen: () => boolean;
  toggle: () => void;
  close: () => void;
}

/** Creates a lazy DevTools wrapper that defers mounting the overlay bundle until first toggle. */
export const createLazyDevToolsBridge = (deps: LazyDevToolsDeps): LazyDevToolsHandle => {
  let handle: LazyDevToolsHandle | null = null;

  const ensureDevTools = async (): Promise<LazyDevToolsHandle> => {
    if (handle) return handle;
    const { mountWorkbenchDevTools } = await import('../../components/devtools/index.ts');

    const mounted = mountWorkbenchDevTools({
      overlayEl: deps.overlayEl,
      getDeviceContext: deps.getDeviceContext,
      getInputManager: deps.getInputManager,
      getPlayer: deps.getPlayer,
      getStoreState: () => ({ ...selectStoreSnapshot(deps.store) }),
      getBackendFlavor: () => deps.getActiveBackend()?.flavor ?? 'jellyfin',
      getBackendId: () => deps.getActiveBackend()?.backendId ?? WORKBENCH_DEFAULTS.storageScope,
      getCapabilitySummary: () =>
        `${applyDeviceTargetPresentation(deps.getDeviceContext()).summary} · ${deps.getActiveBackend()?.label ?? 'Jellyfin'} · ${deps.getServerSummary()}`,
      getPendingBackendFlavor: deps.getPendingBackendFlavor,
      getLayoutControl: () => deps.displayBridge.getLayoutControl(),
      getTelemetrySnapshot: () => ({
        layout: deps.displayBridge.controller.getLayout(),
        memory: { ...getComponentMemoryStats(), ...getDefaultViewportReclaimer().getStats() },
        opsSignals: deps.opsSignals.getSnapshot(),
      }),
      onSelectTheme: (themeId) => {
        const theme = applyTheme(themeId);
        syncPresetFavicon(theme.id, theme.palette);
        deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message: `Theme: ${theme.label}` });
        deps.renderState();
      },
      onSelectTarget: deps.switchDeviceTarget,
      onSelectBackend: (flavor) => { void deps.applyBackendFlavor(flavor, true); },
      onToggleLayoutStrict: deps.toggleStrictLayout,
      onSelectLayoutMode: deps.selectLayoutMode,
      onSelectLayoutScale: deps.selectLayoutScale,
      onToggleOpen: (open, overlay) => deps.spatialNav.setFocusTrap(open ? overlay.shadowRoot : null),
      router: deps.router,
      eventBus: deps.eventBus,
    });

    handle = mounted;
    return mounted;
  };

  return {
    sync: () => {
      if (handle) { handle.sync(); return; }
      if (deps.overlayEl?.open) void ensureDevTools();
    },
    isOpen: () => handle?.isOpen() ?? Boolean(deps.overlayEl?.open),
    toggle: () => {
      if (handle) { handle.toggle(); return; }
      if (deps.overlayEl) {
        deps.overlayEl.open = !deps.overlayEl.open;
        void ensureDevTools().then(() => {
          if (deps.overlayEl?.open) deps.spatialNav.setFocusTrap(deps.overlayEl.shadowRoot);
        });
        return;
      }
      void ensureDevTools().then((dt) => dt.toggle());
    },
    close: () => {
      if (handle) { handle.close(); return; }
      if (deps.overlayEl) deps.overlayEl.open = false;
    },
  };
};
