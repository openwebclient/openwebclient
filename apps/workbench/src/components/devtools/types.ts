import type { ClientRouter, EventBus } from '@openwebclient/core';
import type { DevToolsLayoutControl, SbcDevToolsOverlay } from '@openwebclient/ui-chrome';
import type { DeviceContext, InputManager } from '@openwebclient/platform';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { WorkbenchLayoutMode } from '../../shared/index.ts';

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
  onSelectLayoutMode?(mode: WorkbenchLayoutMode): void;
  onSelectLayoutScale?(scale01: number): void;
  onToggleOpen?(open: boolean, overlay: SbcDevToolsOverlay): void;
  router: ClientRouter;
  eventBus: EventBus;
}
