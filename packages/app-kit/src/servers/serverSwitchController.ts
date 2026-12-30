import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { probeGatewayHealth, type MiddlewareFetchLike } from '@openwebclient/middleware/client';
import { normalizeOrigin, type ServerProfileEntry } from '@openwebclient/middleware/protocol';
import { createServerAuthActions } from './serverAuthActions.ts';
import { probeServerHealth } from './serverHealthProbe.ts';
import { createServerProfileStore, type ServerProfileStore } from './serverProfileStore.ts';
import type { ServerStorageLike } from './serverStorage.ts';
import type { SaveCustomServerInput, ServerSwitchController } from './types.ts';

/** Dependencies and options injected into `createServerSwitchController`. */
export interface ServerSwitchControllerOptions {
  readonly store?: ServerProfileStore;
  readonly storageKey?: string;
  readonly defaultServers?: readonly ServerProfileEntry[];
  readonly protectedServerIds?: readonly string[];
  readonly storage?: ServerStorageLike | null;
  readonly pageOrigin?: string;
  readonly eventTarget?: EventTarget | null;
  readonly fetchImpl?: MiddlewareFetchLike | null;
  readonly onNotify?: (message: string) => void;
  readonly onFlavorSwitch?: (flavor: 'jellyfin' | 'ott') => Promise<void> | void;
  readonly onStateChange?: () => void;
}

const DEFAULT_SWITCH_STORAGE_KEY = STORAGE_KEYS.SERVERS;

/** Creates a runtime server-switcher controller for `/settings` and diagnostics views. */
export const createServerSwitchController = (
  deps: ServerSwitchControllerOptions = {},
): ServerSwitchController => {
  const store = deps.store ?? createServerProfileStore({
    storageKey: deps.storageKey ?? DEFAULT_SWITCH_STORAGE_KEY,
    defaultServers: deps.defaultServers ?? [],
    ...(deps.protectedServerIds !== undefined ? { protectedServerIds: deps.protectedServerIds } : {}),
    ...(deps.storage !== undefined ? { storage: deps.storage } : {}),
    ...(deps.pageOrigin !== undefined ? { pageOrigin: deps.pageOrigin } : {}),
    ...(deps.eventTarget !== undefined ? { eventTarget: deps.eventTarget } : {}),
  });
  let probeStatus = '';
  const auth = createServerAuthActions({
    store,
    ...(deps.fetchImpl !== undefined ? { fetchImpl: deps.fetchImpl } : {}),
    ...(deps.onNotify !== undefined ? { onNotify: deps.onNotify } : {}),
    ...(deps.onStateChange !== undefined ? { onStateChange: deps.onStateChange } : {}),
  });

  const getSummary = (): string => {
    const active = store.getActive();
    const neg = store.getNegotiation();
    return active ? `${active.name} (${neg?.mode ?? active.mode})` : 'No active server';
  };

  const selectServer = async (serverId: string): Promise<boolean> => {
    const prev = store.getActive();
    const detail = store.switchServer(serverId);
    if (!detail) return false;

    probeStatus = '';
    auth.resetAuth(detail.current.targetUrl);
    if (prev?.flavor !== detail.current.flavor) await deps.onFlavorSwitch?.(detail.current.flavor);
    deps.onNotify?.(`Server switched: ${detail.current.name} [${detail.negotiation.mode}]`);
    deps.onStateChange?.();
    return true;
  };

  const saveCustomServer = async (
    input: SaveCustomServerInput,
  ): Promise<{ readonly ok: boolean; readonly error?: string }> => {
    const cleanTarget = normalizeOrigin(input.targetUrl);
    if (!cleanTarget) return { ok: false, error: 'Enter a valid http:// or https:// server URL.' };

    const rawGateway = input.gatewayUrl?.trim() ?? '';
    const cleanGateway = rawGateway ? normalizeOrigin(rawGateway) : null;
    if (rawGateway && !cleanGateway) return { ok: false, error: 'Gateway URL must be a valid http:// or https:// origin.' };

    const id = `custom-${cleanTarget.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
    const label = input.name.trim() || new URL(cleanTarget).host;

    store.upsert({
      id,
      name: label,
      targetUrl: cleanTarget,
      ...(cleanGateway ? { gatewayUrl: cleanGateway } : {}),
      mode: cleanGateway ? 'gateway' : 'direct',
      flavor: input.flavor,
    });

    await selectServer(id);
    return { ok: true };
  };

  const removeServer = (serverId: string): boolean => {
    const removed = store.remove(serverId);
    if (removed) {
      deps.onNotify?.('Removed saved server profile.');
      deps.onStateChange?.();
    }
    return removed;
  };

  const probeActiveGateway = async (): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const active = store.getActive();
    if (!active) {
      probeStatus = 'No active server profile selected.';
      deps.onStateChange?.();
      return { ok: false, message: probeStatus };
    }

    if (!active.gatewayUrl) {
      const customFetch = deps.fetchImpl;
      const direct = await probeServerHealth({
        serverUrl: active.targetUrl,
        ...(deps.pageOrigin ? { pageOrigin: deps.pageOrigin } : {}),
        ...(customFetch ? { fetchImpl: (u, init) => customFetch(u, init) } : {}),
      });
      probeStatus = direct.message;
      deps.onStateChange?.();
      return { ok: direct.ok, message: probeStatus };
    }

    const res = await probeGatewayHealth(active.gatewayUrl, deps.fetchImpl);
    probeStatus = res.ok
      ? `Gateway healthy (${res.payload?.circuitState ?? 'closed'} · ${res.payload?.targetOrigin ?? ''})`
      : `Gateway probe failed (HTTP ${res.status || 'network error'})`;
    deps.onStateChange?.();
    return { ok: res.ok, message: probeStatus };
  };

  return Object.freeze({
    store,
    getSummary,
    getProbeStatus: () => probeStatus,
    getAuthState: auth.getAuthState,
    listProfiles: () => store.list(),
    getActiveProfile: () => store.getActive(),
    getNegotiation: () => store.getNegotiation(),
    selectServer,
    saveCustomServer,
    removeServer,
    probeActiveGateway,
    signInWithPassword: auth.signInWithPassword,
    startQuickConnect: auth.startQuickConnect,
    pollQuickConnect: auth.pollQuickConnect,
  });
};
