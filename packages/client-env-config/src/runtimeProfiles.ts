import type {
  BackendEnvironmentLevel,
  EnvBackendRouteResult,
  OpenClientEnvConfig,
  OpenClientRootEnvConfig,
  ServerConnectionProfile,
} from '@openwebclient/data-types';
import type { PersistedStorage } from '@openwebclient/core/web/persistedStorage';
import { STORAGE_KEYS } from '@openwebclient/primitives';
import { DEFAULT_ROOT_CONFIG } from './defaults.ts';
import { chooseClientEnvConfig } from './resolver.ts';
import {
  BACKEND_ENV_LEVEL_MAP,
  inferBackendEnvLevel,
  normalizeServerConnectionProfile,
  validateRuntimeEndpointUrl,
} from './runtimeProfileValidation.ts';

export type { BackendEnvironmentLevel, EnvBackendRouteResult, ServerConnectionProfile };

/** Options controlling `createRuntimeServerProfileStore`. */
export interface CreateRuntimeServerProfileStoreOptions {
  readonly storage?: PersistedStorage | null;
  readonly storageKey?: string;
  readonly initialProfiles?: ReadonlyArray<ServerConnectionProfile>;
  readonly allowedHosts?: ReadonlyArray<string>;
  readonly now?: () => string;
}

/** Persistent store managing multi-environment server and middleware profiles. */
export interface RuntimeServerProfileStore {
  listProfiles(env?: BackendEnvironmentLevel): ReadonlyArray<ServerConnectionProfile>;
  getActiveProfile(): ServerConnectionProfile | null;
  upsertProfile(profile: ServerConnectionProfile): ServerConnectionProfile;
  removeProfile(profileId: string): boolean;
  setActiveProfile(profileId: string): ServerConnectionProfile | null;
  markConnected(profileId: string, connectedAt?: string): ServerConnectionProfile | null;
  clear(): void;
}

/** Inputs accepted by `selectEnvBackendRoute`. */
export interface SelectEnvBackendRouteOptions {
  readonly env?: BackendEnvironmentLevel;
  readonly href?: string | null;
  readonly clientEnvOverride?: string | null;
  readonly activeProfile?: ServerConnectionProfile | null;
  readonly rootConfig?: OpenClientRootEnvConfig<OpenClientEnvConfig>;
  readonly allowedHosts?: ReadonlyArray<string>;
  readonly providerKind?: 'jellyfin' | 'ott';
}

const DEFAULT_STORAGE_KEY = STORAGE_KEYS.RUNTIME_PROFILES;

/** Creates a secret-safe `RuntimeServerProfileStore` backed by optional `PersistedStorage`. */
export const createRuntimeServerProfileStore = (options: CreateRuntimeServerProfileStoreOptions = {}): RuntimeServerProfileStore => {
  const { storage = null, storageKey = DEFAULT_STORAGE_KEY, initialProfiles = [], allowedHosts, now = () => new Date().toISOString() } = options;
  const saved = storage?.get<{ activeId?: string | null; profiles?: ServerConnectionProfile[] }>(storageKey, {});
  const profiles = new Map<string, ServerConnectionProfile>();

  for (const item of saved?.profiles ?? initialProfiles) {
    const clean = normalizeServerConnectionProfile(item, allowedHosts);
    profiles.set(clean.id, clean);
  }

  let activeId: string | null = saved?.activeId && profiles.has(saved.activeId) ? saved.activeId : ([...profiles.keys()][0] ?? null);
  const persist = () => { storage?.set(storageKey, { activeId, profiles: [...profiles.values()] }); };

  const store: RuntimeServerProfileStore = Object.freeze({
    listProfiles: (env?: BackendEnvironmentLevel) =>
      Object.freeze([...profiles.values()].filter((p) => (env ? p.env === env : true))),
    getActiveProfile: () => (activeId ? profiles.get(activeId) ?? null : null),
    upsertProfile(profile: ServerConnectionProfile) {
      const clean = normalizeServerConnectionProfile(profile, allowedHosts);
      profiles.set(clean.id, clean);
      if (!activeId) activeId = clean.id;
      persist();
      return clean;
    },
    removeProfile(profileId: string) {
      const removed = profiles.delete(profileId);
      if (activeId === profileId) activeId = [...profiles.keys()][0] ?? null;
      if (removed) persist();
      return removed;
    },
    setActiveProfile(profileId: string) {
      if (!profiles.has(profileId)) return null;
      activeId = profileId;
      persist();
      return profiles.get(profileId) ?? null;
    },
    markConnected(profileId: string, connectedAt = now()) {
      const existing = profiles.get(profileId);
      if (!existing) return null;
      const updated = Object.freeze({ ...existing, lastConnectedAt: connectedAt });
      profiles.set(profileId, updated);
      persist();
      return updated;
    },
    clear() {
      profiles.clear();
      activeId = null;
      storage?.remove(storageKey);
    },
  });
  return store;
};

/** Selects the active backend/middleware route for an environment level and optional active profile. */
export const selectEnvBackendRoute = (options: SelectEnvBackendRouteOptions = {}): EnvBackendRouteResult => {
  const env: BackendEnvironmentLevel = options.env ?? inferBackendEnvLevel(options.href);
  const canonicalBackendEnv = BACKEND_ENV_LEVEL_MAP[env];

  if (options.activeProfile) {
    const clean = normalizeServerConnectionProfile(options.activeProfile, options.allowedHosts);
    const targetUrl = clean.viaMiddleware && clean.middlewareUrl ? clean.middlewareUrl : clean.serverUrl;
    return Object.freeze({
      env: clean.env, canonicalBackendEnv: BACKEND_ENV_LEVEL_MAP[clean.env], providerKind: clean.providerKind,
      targetUrl, serverUrl: clean.serverUrl, viaMiddleware: clean.viaMiddleware,
      ...(clean.middlewareUrl ? { middlewareUrl: clean.middlewareUrl } : {}),
      profileId: clean.id, source: 'profile',
    });
  }

  const resolved = chooseClientEnvConfig({
    rootConfig: options.rootConfig ?? DEFAULT_ROOT_CONFIG,
    signals: {
      ...(options.href !== undefined ? { href: options.href } : {}),
      ...(options.clientEnvOverride !== undefined ? { clientEnvOverride: options.clientEnvOverride } : {}),
      backendEnvOverride: canonicalBackendEnv,
    },
  });

  const kind = options.providerKind ?? resolved.config.defaults.defaultBackendFlavor;
  const rawUrl = kind === 'ott' ? resolved.config.providers.ott.baseUrl : resolved.config.providers.jellyfin.serverUrl;
  const serverUrl = validateRuntimeEndpointUrl(rawUrl, `providers.${kind}`, options.allowedHosts);

  return Object.freeze({
    env, canonicalBackendEnv, providerKind: kind, targetUrl: serverUrl, serverUrl,
    viaMiddleware: false, profileId: null, source: 'env-config',
  });
};
