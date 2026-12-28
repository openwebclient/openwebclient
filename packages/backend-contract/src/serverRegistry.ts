import type { PersistedStorage } from '@openwebclient/data-types/runtime';
import type { FetchLike } from './httpClient.ts';
import type { BackendEnvironmentLevel } from './types/reactiveRuntimeConfig.ts';

/** Persisted server endpoint metadata for multi-server Jellyfin or OTT switching. */
export interface SavedServerProfile {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly flavor: 'jellyfin' | 'ott';
  readonly version?: string;
  readonly viaMiddleware?: boolean;
  readonly middlewareUrl?: string;
  readonly env?: BackendEnvironmentLevel;
}

/** Health and discovery metadata returned from probing `/System/Info/Public`. */
export interface ServerPingResult {
  readonly ok: boolean;
  readonly url: string;
  readonly serverName?: string;
  readonly version?: string;
  readonly startupWizardCompleted?: boolean;
}

/** Persistent registry for managing, switching, and probing saved media server profiles. */
export interface ServerRegistry {
  listServers(): ReadonlyArray<SavedServerProfile>;
  getActiveServer(): SavedServerProfile | null;
  upsertServer(profile: SavedServerProfile): SavedServerProfile;
  removeServer(serverId: string): boolean;
  setActiveServer(serverId: string): SavedServerProfile | null;
  pingServer(url: string): Promise<ServerPingResult>;
}

const STORAGE_KEY = 'backend:server-registry';

/**
 * Multi-server profile registry persisting Jellyfin/OTT server URLs in
 * `PersistedStorage` with live `/System/Info/Public` health/discovery probing.
 */
export function createServerRegistry(options: {
  storage?: PersistedStorage | null;
  fetchImpl?: FetchLike | null;
  initialServers?: ReadonlyArray<SavedServerProfile>;
} = {}): ServerRegistry {
  const { storage = null, initialServers = [] } = options;
  const fetchFn: FetchLike | null =
    options.fetchImpl ?? (typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null);

  const saved = storage?.get<{ activeId?: string | null; servers?: SavedServerProfile[] }>(STORAGE_KEY, {});
  const servers = new Map<string, SavedServerProfile>();
  for (const s of saved?.servers ?? initialServers) {
    if (s?.id && s?.url) servers.set(s.id, Object.freeze({ ...s }));
  }
  let activeId: string | null = saved?.activeId ?? (servers.size > 0 ? [...servers.keys()][0] ?? null : null);

  function persist(): void {
    storage?.set(STORAGE_KEY, { activeId, servers: [...servers.values()] });
  }

  return Object.freeze({
    listServers: () => Object.freeze([...servers.values()]),
    getActiveServer: () => (activeId ? servers.get(activeId) ?? null : null),
    upsertServer(profile: SavedServerProfile) {
      const clean: SavedServerProfile = Object.freeze({
        ...profile,
        url: String(profile.url).replace(/\/+$/, ''),
      });
      servers.set(clean.id, clean);
      if (!activeId) activeId = clean.id;
      persist();
      return clean;
    },
    removeServer(serverId: string) {
      const removed = servers.delete(serverId);
      if (activeId === serverId) activeId = [...servers.keys()][0] ?? null;
      if (removed) persist();
      return removed;
    },
    setActiveServer(serverId: string) {
      if (!servers.has(serverId)) return null;
      activeId = serverId;
      persist();
      return servers.get(serverId) ?? null;
    },
    async pingServer(url: string): Promise<ServerPingResult> {
      const cleanUrl = String(url || '').replace(/\/+$/, '');
      if (!cleanUrl || !fetchFn) return { ok: false, url: cleanUrl };
      try {
        const res = await fetchFn(`${cleanUrl}/System/Info/Public`, { method: 'GET' });
        if (!res.ok) return { ok: false, url: cleanUrl };

        const rawInfo = await res.json();
        const info = rawInfo && typeof rawInfo === 'object' ? rawInfo : {};
        const serverName = Reflect.get(info, 'ServerName');
        const version = Reflect.get(info, 'Version');
        const wizardCompleted = Reflect.get(info, 'StartupWizardCompleted');

        return {
          ok: true,
          url: cleanUrl,
          ...(typeof serverName === 'string' ? { serverName } : {}),
          ...(typeof version === 'string' ? { version } : {}),
          ...(typeof wizardCompleted === 'boolean' ? { startupWizardCompleted: wizardCompleted } : {}),
        };
      } catch {
        return { ok: false, url: cleanUrl };
      }
    },
  });
}
