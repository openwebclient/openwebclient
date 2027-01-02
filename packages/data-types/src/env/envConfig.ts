import type { BackendCapabilities } from '../backend.ts';
import type { BackendEnvId, BackendEnvironmentLevel, CanonicalBackendEnvId, ClientEnvId } from './envConstants.ts';

export {
  BACKEND_ENV_LEVELS,
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
  SERVER_PROVIDER_FLAVORS,
  isBackendEnvLevel,
  isCanonicalBackendEnv,
  isCanonicalClientEnv,
  isServerProviderFlavor,
  type BackendEnvId,
  type BackendEnvironmentLevel,
  type CanonicalBackendEnvId,
  type CanonicalClientEnvId,
  type ClientEnvId,
  type ServerProviderFlavor,
} from './envConstants.ts';
/** Canonical deployed workspace SPA surface identifiers consolidated across repositories. */
export type SpaSurfaceId = 'workbench' | 'media-composer' | 'platform-demos' | 'portfolio';

/** Consolidated runtime deployment settings and asset contracts for a workspace SPA surface. */
export interface SpaDeploymentSurfaceConfig {
  readonly canonicalOrigin: string;
  readonly themeStorageKey: string;
  readonly manifestPath: string;
  readonly opsSignalsEndpointUrl: string | null;
  readonly runtimeConfigScriptPath?: string;
  readonly releaseTargetPath?: string;
  readonly jwksUrl?: string;
  readonly shakaVendorPath?: string;
  readonly subpaths?: ReadonlyArray<string>;
}

/** Ordered rule pairing a URL matcher regex with a finite-state client environment identifier. */
export interface UrlToClientEnvEntry {
  readonly urlRegex: RegExp;
  readonly clientEnv: ClientEnvId;
}

/** Ordered list of URL matcher entries evaluated top-to-bottom on runtime URL lookup. */
export type UrlToClientEnvMap = ReadonlyArray<UrlToClientEnvEntry>;
/** Mapping from every supported client environment state onto its target backend environment state. */
export type ClientEnvToBackendEnvMap = Readonly<Record<string, BackendEnvId>>;

/** Connection settings and capability flags for the Jellyfin provider in one runtime environment. */
export interface JellyfinProviderEnvConfig {
  readonly serverUrl: string;
  readonly clientName: string;
  readonly deviceName: string;
  readonly version: string;
  readonly capabilities: BackendCapabilities;
}

/** Connection settings and capability flags for the Streaming OTT provider in one runtime environment. */
export interface OttProviderEnvConfig {
  readonly baseUrl: string;
  readonly clientId: string;
  readonly capabilities: BackendCapabilities;
}

/** Security-plane and operational telemetry service endpoints for one runtime environment. */
export interface PlatformServicesEnvConfig {
  readonly securityPlaneBaseUrl: string;
  readonly opsSignalsEndpointUrl: string | null;
  readonly jwksUrl: string;
  readonly metricsSampleRate: number;
}

/** Feature and playback runtime defaults bundled for one OpenClient environment profile. */
export interface ClientRuntimeDefaults {
  readonly defaultBackendFlavor: 'jellyfin' | 'ott';
  readonly notificationAutoDismissMs: number;
  readonly playheadUpdateIntervalMs: number;
  readonly remoteConfigEnabled: boolean;
}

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

/** Provider-wired and cross-SPA deployment configuration record for one backend environment tier. */
export interface OpenClientEnvConfig {
  readonly env: CanonicalBackendEnvId;
  readonly label: string;
  readonly providers: {
    readonly jellyfin: JellyfinProviderEnvConfig;
    readonly ott: OttProviderEnvConfig;
    readonly platform: PlatformServicesEnvConfig;
  };
  readonly deployments: Readonly<Record<SpaSurfaceId, SpaDeploymentSurfaceConfig>>;
  readonly servers: ReadonlyArray<SavedServerProfile>;
  readonly defaults: ClientRuntimeDefaults;
}

/** Root dictionary mapping every finite-state backend environment to its provider-wired config. */
export type OpenClientRootEnvConfig<TConfig = OpenClientEnvConfig> = Readonly<Record<string, TConfig>>;
