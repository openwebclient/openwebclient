import type { SavedServerProfile } from '@openwebclient/backend-contract/serverRegistry';
import type { BackendCapabilities } from '@openwebclient/backend-contract/types';

/** Canonical finite-state backend environment tiers supported across OpenClient providers. */
export type CanonicalBackendEnvId = 'dev' | 'stg' | 'preprod' | 'prod';

/** Backend environment identifier preserving strict canonical autocomplete plus custom extensions. */
export type BackendEnvId = CanonicalBackendEnvId | (string & {});

/** Canonical finite-state client runtime environment identifiers mapped from host URLs or overrides. */
export type CanonicalClientEnvId =
  | 'local'
  | 'sbx'
  | 'dev'
  | 'stg'
  | 'preprod'
  | 'prod'
  | 'tv_webos_prod'
  | 'tv_tizen_prod'
  | 'workbench_prod'
  | 'platform_prod'
  | 'portfolio_prod';

/** Client runtime environment identifier supporting built-in states and custom extensions. */
export type ClientEnvId = CanonicalClientEnvId | (string & {});

/** Canonical deployed workspace SPA surface identifiers consolidated across all 4 repositories. */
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

/** Explicit runtime inputs evaluated dynamically without relying on module-scope ambient globals. */
export interface RuntimeEnvSignals {
  readonly href?: string | null;
  readonly clientEnvOverride?: string | null;
  readonly backendEnvOverride?: string | null;
}

/** Options controlling runtime environment evaluation, validation, and failure/fallback behavior. */
export interface ChooseClientEnvConfigOptions<TConfig = OpenClientEnvConfig> {
  readonly urlToClientEnvMap?: UrlToClientEnvMap;
  readonly clientEnvToBackendEnvMap?: ClientEnvToBackendEnvMap;
  readonly rootConfig?: OpenClientRootEnvConfig<TConfig>;
  readonly signals?: RuntimeEnvSignals;
  readonly fallbackEnv?: BackendEnvId;
  readonly failClosed?: boolean;
  readonly onWarning?: (warning: Error) => void;
}

/** Deterministic, schema-versioned resolution result produced by `chooseClientEnvConfig`. */
export interface ResolvedClientEnvConfig<TConfig = OpenClientEnvConfig> {
  readonly schemaVersion: '1.0.0';
  readonly config: TConfig;
  readonly currentClientEnv: ClientEnvId;
  readonly currentBackendEnv: BackendEnvId;
  readonly source: 'override' | 'url-rule' | 'fallback';
}
