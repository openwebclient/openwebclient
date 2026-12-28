import type { ClientRouter, EventBus } from '@openwebclient/core';
import type { DeviceContext, InputManager } from '@openwebclient/platform';
import type { DevToolsLayoutControl, DevToolsOptionItem, SbcDevToolsOverlay } from '@openwebclient/ui-chrome';

/** Structural player slice inspected by `mountAppDevTools` without coupling to a concrete engine class. */
export interface DevToolsPlayerLike {
  getState(): object;
}

/** Runtime accessors passed into `mountAppDevTools` and `installAppDebugInspector`. */
export interface AppDevToolsContext {
  readonly appName?: string | undefined;
  readonly version?: string | undefined;
  readonly overlayEl?: SbcDevToolsOverlay | null | undefined;
  readonly backendOptions?: ReadonlyArray<DevToolsOptionItem> | undefined;
  readonly registeredComponentsCount?: number | undefined;
  readonly initialFlags?: Readonly<Record<string, boolean>> | undefined;
  getDeviceContext(): DeviceContext;
  getInputManager(): InputManager;
  getPlayer(): DevToolsPlayerLike;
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
  readonly router: ClientRouter;
  readonly eventBus: EventBus;
}

/** Control handle returned by `mountAppDevTools`. */
export interface AppDevToolsHandle {
  sync(): void;
  toggle(): void;
  isOpen(): boolean;
  close(): void;
  teardown(): void;
}
