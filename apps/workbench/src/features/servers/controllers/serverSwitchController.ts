import {
  createServerSwitchController as createAppKitServerSwitchController,
  type SaveCustomServerInput,
  type ServerSwitchController as AppKitServerSwitchController,
} from '@openwebclient/app-kit/servers';
import type { MiddlewareFetchLike } from '@openwebclient/middleware/client';
import {
  createWorkbenchServerStore,
  type CapabilityNegotiationResult,
  type ServerProfileEntry,
  type ServerStorageLike,
  type WorkbenchServerStore,
} from '../state/index.ts';

export type { SaveCustomServerInput };

/** Dependencies injected into `createServerSwitchController`. */
export interface ServerSwitchControllerDeps {
  readonly storage?: ServerStorageLike | null;
  readonly pageOrigin?: string;
  readonly eventTarget?: EventTarget | null;
  readonly fetchImpl?: MiddlewareFetchLike | null;
  readonly onNotify?: (message: string) => void;
  readonly onFlavorSwitch?: (flavor: 'jellyfin' | 'ott') => Promise<void> | void;
  readonly onStateChange?: () => void;
}

/** Runtime server switcher controller coordinating profile store, gateway probes, and flavor sync. */
export interface ServerSwitchController extends AppKitServerSwitchController {
  readonly store: WorkbenchServerStore;
  getSummary(): string;
  getProbeStatus(): string;
  listProfiles(): readonly ServerProfileEntry[];
  getActiveProfile(): ServerProfileEntry | null;
  getNegotiation(): CapabilityNegotiationResult | null;
}

/** Creates the runtime server-switcher controller for Workbench `/settings` and diagnostics. */
export const createServerSwitchController = (deps: ServerSwitchControllerDeps = {}): ServerSwitchController => {
  const store = createWorkbenchServerStore({
    ...(deps.storage !== undefined ? { storage: deps.storage } : {}),
    ...(deps.pageOrigin !== undefined ? { pageOrigin: deps.pageOrigin } : {}),
    ...(deps.eventTarget !== undefined ? { eventTarget: deps.eventTarget } : {}),
  });

  return createAppKitServerSwitchController({
    store,
    ...(deps.pageOrigin !== undefined ? { pageOrigin: deps.pageOrigin } : {}),
    ...(deps.fetchImpl !== undefined ? { fetchImpl: deps.fetchImpl } : {}),
    ...(deps.onNotify !== undefined ? { onNotify: deps.onNotify } : {}),
    ...(deps.onFlavorSwitch !== undefined ? { onFlavorSwitch: deps.onFlavorSwitch } : {}),
    ...(deps.onStateChange !== undefined ? { onStateChange: deps.onStateChange } : {}),
  });
};
