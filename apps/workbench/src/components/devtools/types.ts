import type {
  ClientRouter,
  DevToolsLayoutControl,
  DeviceContext,
  EventBus,
  InputManager,
  PlaybackEngine,
  SbcDevToolsOverlay,
} from '#src/index.js';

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
