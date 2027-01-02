import { STORE_ACTIONS } from '@openwebclient/core';
import { createServerConnectionStore, type AuthenticatedServerPayload, type ServerConnectionStorageLike } from '@openwebclient/app-kit/servers';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { LoadLiveJellyfinSnapshotInput } from '../../features/catalog/index.ts';
import type { WorkbenchBackendSnapshot, WorkbenchSampleItem } from '../../shared/index.ts';

/** Dependencies for restoring a persisted Jellyfin session on Workbench boot. */
export interface WorkbenchSessionRestoreDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly getPlayer: () => PlaybackEngine;
  readonly onSummaryChange: (summary: string) => void;
  readonly setActiveBackend: (backend: WorkbenchBackendSnapshot) => void;
  readonly setActiveItems: (items: ReadonlyArray<WorkbenchSampleItem>) => void;
  readonly setActivePlayingItem: (item: WorkbenchSampleItem | null) => void;
  readonly renderState: () => void;
  readonly storage?: ServerConnectionStorageLike | null;
  readonly loadSnapshot?: (input: LoadLiveJellyfinSnapshotInput) => Promise<WorkbenchBackendSnapshot>;
}

const isAuthExpiredError = (err: unknown): boolean => {
  if (!err || typeof err !== 'object') return false;
  const status = Reflect.get(err, 'status');
  if (status === 401 || status === 403) return true;

  const code = Reflect.get(err, 'code');
  if (typeof code === 'string' && code.startsWith('ERR-AUTH')) return true;
  const msg = err instanceof Error ? err.message : String(Reflect.get(err, 'message') ?? '');
  return /\b401\b|unauthorized|session expired|invalid token/i.test(msg);
};

/** Persists an authenticated Jellyfin session so reloads can restore without re-entering credentials. */
export const persistJellyfinSession = (
  payload: AuthenticatedServerPayload,
  storage?: ServerConnectionStorageLike | null,
): void => {
  const connStore = createServerConnectionStore(storage !== undefined ? { storage } : {});
  const active = connStore.getActive();
  const id = active?.flavor === 'jellyfin' && active.id ? active.id : 'jellyfin-live';

  connStore.save({
    id,
    name: payload.serverName?.trim() || payload.serverUrl,
    targetUrl: payload.serverUrl,
    mode: 'direct',
    flavor: 'jellyfin',
    userId: payload.user.id,
    username: payload.user.name ?? null,
    accessToken: payload.accessToken,
  }, true);
};

/** Clears active credentials while preserving the saved `serverUrl` for fast re-login. */
export const clearJellyfinSession = (storage?: ServerConnectionStorageLike | null): void => {
  createServerConnectionStore(storage !== undefined ? { storage } : {}).disconnect();
};

/** Returns the saved `serverUrl` from the active connection profile, if any. */
export const getSavedServerUrl = (storage?: ServerConnectionStorageLike | null): string | undefined =>
  createServerConnectionStore(storage !== undefined ? { storage } : {}).getActive()?.targetUrl || undefined;

/** Attempts to restore a persisted Jellyfin session on boot; clears expired token on 401. */
export const restoreJellyfinSession = async (deps: WorkbenchSessionRestoreDeps): Promise<boolean> => {
  const connStore = createServerConnectionStore(deps.storage !== undefined ? { storage: deps.storage } : {});
  const active = connStore.getActive();
  if (!active || active.flavor !== 'jellyfin' || !active.targetUrl?.trim()) return false;

  const userId = active.userId?.trim() ?? '';
  const accessToken = active.accessToken?.trim() ?? '';
  if (!accessToken || !userId) {
    if (accessToken || active.userId) connStore.disconnect();
    return false;
  }

  try {
    const load = deps.loadSnapshot ?? (await import('../../features/catalog/index.ts')).loadLiveJellyfinSnapshot;
    const snapshot = await load({
      serverUrl: active.targetUrl,
      serverName: active.name,
      user: { id: userId, name: active.username ?? null },
      accessToken,
    });

    deps.setActiveBackend(snapshot);
    deps.setActiveItems(snapshot.items);
    const first = snapshot.heroItem ?? snapshot.items[0] ?? null;

    deps.setActivePlayingItem(first);
    if (first && !snapshot.mixedContentOrigin) {
      const nextUp = (await snapshot.resolveNextEpisode?.(first).catch(() => null)) ?? snapshot.items[1] ?? null;
      deps.getPlayer().load(first, { upNextItem: nextUp });
    }

    deps.onSummaryChange(snapshot.label);
    deps.renderState();
    return true;
  } catch (err) {
    if (isAuthExpiredError(err)) {
      connStore.disconnect();
      deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, {
        message: 'Jellyfin session expired. Sign in again to reconnect.',
      });
    }
    return false;
  }
};
