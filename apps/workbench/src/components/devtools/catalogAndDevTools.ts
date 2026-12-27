import { COMPONENT_GROUP_MAP } from '@openwebclient/all/lazy-registry';
import {
  DEVICE_TARGET_OPTIONS,
  getActiveTheme,
  installAutomationBridge,
  listThemePresets,
  readRecordString,
  type ClientRouter,
  type DevToolsLayoutControl,
  type DeviceContext,
  type EventBus,
  type InputManager,
  type PlaybackEngine,
  type SbcDevToolsOverlay,
} from '#src/index.js';
import { selectPlayerState } from '../../shared/index.ts';
import { bindDevToolsDocumentEvents } from './devToolsEventBindings.ts';
import { mountWorkbenchDebugBridge } from './workbenchDebugBridge.ts';

/** Runtime accessors passed to the workbench DevTools overlay and automation bridge. */
export interface WorkbenchDevToolsContext {
  overlayEl?: SbcDevToolsOverlay | null;
  getDeviceContext(): DeviceContext;
  getInputManager(): InputManager;
  getPlayer(): PlaybackEngine;
  getStoreState?(): Record<string, unknown>;
  getBackendFlavor(): string;
  getBackendId(): string;
  getCapabilitySummary(): string;
  getPendingBackendFlavor?(): string | null;
  getLayoutControl?(): DevToolsLayoutControl;
  getTelemetrySnapshot(): Record<string, unknown>;
  onSelectTheme(themeId: string): void;
  onSelectTarget(targetId: string): void;
  onSelectBackend(flavor: string): void;
  onToggleLayoutStrict?(enabled: boolean): void;
  onSelectLayoutMode?(mode: string): void;
  onSelectLayoutScale?(scale01: number): void;
  onToggleOpen?(open: boolean, overlay: SbcDevToolsOverlay): void;
  router: ClientRouter;
  eventBus: EventBus;
}

const BACKEND_OPTIONS = Object.freeze([
  { id: 'jellyfin', label: 'Jellyfin Server' },
  { id: 'ott', label: 'Streaming OTT' },
]);

function createOverlayElement(): SbcDevToolsOverlay {
  const holder: object = { el: document.createElement('sbc-devtools-overlay') };
  const overlay: SbcDevToolsOverlay = Reflect.get(holder, 'el');
  document.body.appendChild(overlay);
  return overlay;
}

/** Wires the production-blended `sbc-devtools-overlay` (Theme, Target, Source, Flags, Telemetry) and automation bridge. */
export function mountWorkbenchDevTools(ctx: WorkbenchDevToolsContext): {
  sync(): void;
  toggle(): void;
  isOpen(): boolean;
  close(): void;
  teardown(): void;
} {
  const flags: Record<string, boolean> = {
    skipIntro: true,
    upNext: true,
    bifThumbnails: true,
    ssaiSeekLock: true,
  };
  const recentEvents: Array<{ eventName: string; timestamp: number }> = [];
  const overlay = ctx.overlayEl ?? createOverlayElement();

  const offBus = ctx.eventBus.on('*', (ev) => {
    const evType = ev && typeof ev === 'object' ? readRecordString(ev, 'type') : undefined;
    recentEvents.push({ eventName: evType || 'event', timestamp: Date.now() });
    if (recentEvents.length > 20) recentEvents.shift();
    if (overlay.open) sync();
  });

  function sync(): void {
    const layoutControl = ctx.getLayoutControl?.();
    if (layoutControl) flags['strictBinding'] = layoutControl.strictBinding;

    overlay.snapshot = {
      targetId: ctx.getDeviceContext().targetId,
      targetOptions: DEVICE_TARGET_OPTIONS.map((t) => ({ id: t.id, label: t.label })),
      themeId: getActiveTheme().id,
      themeOptions: listThemePresets().map((p) => ({ id: p.id, label: p.label })),
      backendId: ctx.getBackendId(),
      backendFlavor: ctx.getBackendFlavor(),
      backendOptions: BACKEND_OPTIONS,
      sourceBusyFlavor: ctx.getPendingBackendFlavor?.() ?? null,
      capabilitySummary: ctx.getCapabilitySummary(),
      ...(layoutControl !== undefined ? { layoutControl } : {}),
      route: ctx.router.getCurrent().path,
      basePath: ctx.router.basePath,
      flags: { ...flags },
      qos: {
        registeredComponents: Object.keys(COMPONENT_GROUP_MAP).length,
        playbackStatus: selectPlayerState(ctx.getPlayer()).status,
        ...ctx.getTelemetrySnapshot(),
      },
      recentEvents,
    };
  }

  bindDevToolsDocumentEvents({
    flags,
    overlay,
    sync,
    onSelectTheme: ctx.onSelectTheme,
    onSelectTarget: ctx.onSelectTarget,
    onSelectBackend: ctx.onSelectBackend,
    onToggleLayoutStrict: ctx.onToggleLayoutStrict,
    onSelectLayoutMode: ctx.onSelectLayoutMode,
    onSelectLayoutScale: ctx.onSelectLayoutScale,
    onToggleOpen: ctx.onToggleOpen,
  });

  installAutomationBridge({
    target: {
      getRoute: () => ctx.router.getCurrent().path,
      getFocusedId: () => ctx.getInputManager().getFocusedId(),
      getPlaybackMetrics: () => ({ status: selectPlayerState(ctx.getPlayer()).status }),
      getFeatureFlags: () => ({ ...flags }),
      dispatchRemoteKey: (key, keyCode) => ctx.getInputManager().handleKeyEvent({
        key,
        ...(keyCode !== undefined ? { keyCode } : {}),
      }),
    },
  });

  const debugHandle = mountWorkbenchDebugBridge(ctx, flags);
  sync();

  return {
    sync,
    toggle: () => { overlay.open = !overlay.open; ctx.onToggleOpen?.(overlay.open, overlay); },
    isOpen: () => overlay.open,
    close: () => { overlay.open = false; ctx.onToggleOpen?.(false, overlay); },
    teardown: () => { offBus(); debugHandle.uninstall(); },
  };
}
