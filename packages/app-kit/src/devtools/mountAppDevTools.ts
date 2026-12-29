import { isRecord } from '@openwebclient/primitives/guards';
import {
  installAutomationBridge,
  installDebugInspector,
} from '@openwebclient/platform';
import type { DevToolsOptionItem, SbcDevToolsOverlay } from '@openwebclient/ui-chrome';
import {
  DEVICE_TARGET_OPTIONS,
  getActiveTheme,
  listThemePresets,
  readRecordString,
} from '@openwebclient/ui-kit';
import { bindAppDevToolsEvents } from './devToolsEvents.ts';
import type { AppDevToolsContext, AppDevToolsHandle } from './types.ts';

const DEFAULT_BACKEND_OPTIONS: ReadonlyArray<DevToolsOptionItem> = Object.freeze([
  { id: 'jellyfin', label: 'Jellyfin Server' },
  { id: 'ott', label: 'Streaming OTT' },
]);

const createOverlayElement = (): SbcDevToolsOverlay => {
  const holder: object = { el: document.createElement('sbc-devtools-overlay') };
  const overlay: SbcDevToolsOverlay = Reflect.get(holder, 'el');
  document.body.appendChild(overlay);
  return overlay;
};

const readPlayerStatus = (player: AppDevToolsContext['getPlayer'] extends () => infer P ? P : never): string => {
  const state = player.getState?.();
  return isRecord(state) && typeof state['status'] === 'string' ? state['status'] : 'idle';
};

/** Wires `<sbc-devtools-overlay>`, automation bridge, and redacted `globalThis.__OPENCLIENT_DEBUG__` facade. */
export const mountAppDevTools = (ctx: AppDevToolsContext): AppDevToolsHandle => {
  const flags: Record<string, boolean> = {
    skipIntro: true,
    upNext: true,
    bifThumbnails: true,
    ssaiSeekLock: true,
    ...(ctx.initialFlags ?? {}),
  };
  const recentEvents: Array<{ eventName: string; timestamp: number }> = [];
  const overlay = ctx.overlayEl ?? createOverlayElement();

  const offBus = ctx.eventBus.on('*', (ev) => {
    const evType = ev && typeof ev === 'object' ? readRecordString(ev, 'type') : undefined;
    recentEvents.push({ eventName: evType || 'event', timestamp: Date.now() });
    if (recentEvents.length > 20) recentEvents.shift();
    if (overlay.open) sync();
  });

  const sync = (): void => {
    const layoutControl = ctx.getLayoutControl?.();
    if (layoutControl) flags['strictBinding'] = layoutControl.strictBinding;

    const playerStatus = readPlayerStatus(ctx.getPlayer());
    overlay.snapshot = {
      targetId: ctx.getDeviceContext().targetId,
      targetOptions: DEVICE_TARGET_OPTIONS.map((t) => ({ id: t.id, label: t.label })),
      themeId: getActiveTheme().id,
      themeOptions: listThemePresets().map((p) => ({ id: p.id, label: p.label })),
      backendId: ctx.getBackendId(),
      backendFlavor: ctx.getBackendFlavor(),
      backendOptions: ctx.backendOptions ?? DEFAULT_BACKEND_OPTIONS,
      sourceBusyFlavor: ctx.getPendingBackendFlavor?.() ?? null,
      capabilitySummary: ctx.getCapabilitySummary(),
      ...(layoutControl !== undefined ? { layoutControl } : {}),
      route: ctx.router.getCurrent().path,
      basePath: ctx.router.basePath,
      flags: { ...flags },
      qos: {
        ...(ctx.registeredComponentsCount !== undefined ? { registeredComponents: ctx.registeredComponentsCount } : {}),
        playbackStatus: playerStatus,
        ...ctx.getTelemetrySnapshot(),
      },
      recentEvents,
    };
  };

  const offEvents = bindAppDevToolsEvents({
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

  const automation = installAutomationBridge({
    target: {
      getRoute: () => ctx.router.getCurrent().path,
      getFocusedId: () => ctx.getInputManager().getFocusedId(),
      getPlaybackMetrics: () => ({ status: readPlayerStatus(ctx.getPlayer()) }),
      getFeatureFlags: () => ({ ...flags }),
      dispatchRemoteKey: (key, keyCode) => ctx.getInputManager().handleKeyEvent({
        key,
        ...(keyCode !== undefined ? { keyCode } : {}),
      }),
    },
  });

  const allowMutations =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1';

  const debugHandle = installDebugInspector({
    appName: ctx.appName ?? 'OpenClient SPA',
    version: ctx.version ?? '0.1.30',
    getStoreState: () => ({
      route: ctx.router.getCurrent().path,
      backendFlavor: ctx.getBackendFlavor(),
      backendId: ctx.getBackendId(),
      ...(ctx.getStoreState?.() ?? ctx.getTelemetrySnapshot()),
    }),
    getPlayerState: () => ({ ...ctx.getPlayer().getState() }),
    getDeviceState: () => ctx.getDeviceContext(),
    getFlagsState: () => ({ ...flags }),
    allowMutations,
  });

  sync();

  return {
    sync,
    toggle: () => { overlay.open = !overlay.open; ctx.onToggleOpen?.(overlay.open, overlay); },
    isOpen: () => overlay.open,
    close: () => { overlay.open = false; ctx.onToggleOpen?.(false, overlay); },
    teardown: () => { offBus(); offEvents(); automation.uninstall(); debugHandle.uninstall(); },
  };
};
