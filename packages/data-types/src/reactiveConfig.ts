import { createEnumGuard, freezeEnumValues } from './enumGuard.ts';
import type {
  BackendEnvironmentLevel,
  CanonicalBackendEnvId,
  OpenClientEnvConfig,
  ResolvedClientEnvConfig,
  RuntimeEnvSignals,
} from './env/index.ts';

export type { BackendEnvironmentLevel };

/** Canonical transport strategies selected between direct requests and the HTTPS/WSS gateway. */
export const TRANSPORT_MODE = /*#__PURE__*/ Object.freeze({
  DIRECT: 'direct',
  GATEWAY: 'gateway',
} as const);

/** Transport strategy selected between direct browser/TV requests and the HTTPS/WSS gateway. */
export type TransportMode = (typeof TRANSPORT_MODE)[keyof typeof TRANSPORT_MODE];

/** Ordered canonical transport modes. */
export const TRANSPORT_MODES: readonly TransportMode[] = freezeEnumValues(TRANSPORT_MODE);

/** Runtime type guard verifying whether a value is a canonical `TransportMode`. */
export const isTransportMode = createEnumGuard(TRANSPORT_MODES);

/** Runtime server connection profile persisted without raw credential tokens. */
export interface ServerConnectionProfile {
  readonly id: string;
  readonly name: string;
  readonly providerKind: 'jellyfin' | 'ott' | 'peertube' | 'custom' | (string & {});
  readonly serverUrl: string;
  readonly viaMiddleware: boolean;
  readonly middlewareUrl?: string;
  readonly env: BackendEnvironmentLevel;
  readonly lastConnectedAt?: string;
  readonly defaultThemeId?: string;
  readonly defaultDisplayMode?: string;
  readonly autoApplyPresentation?: boolean;
}

/** Resolved runtime route pointing directly to a backend or through a middleware URL. */
export interface EnvBackendRouteResult {
  readonly env: BackendEnvironmentLevel;
  readonly canonicalBackendEnv: CanonicalBackendEnvId;
  readonly providerKind: string;
  readonly targetUrl: string;
  readonly serverUrl: string;
  readonly viaMiddleware: boolean;
  readonly middlewareUrl?: string;
  readonly profileId: string | null;
  readonly source: 'profile' | 'env-config';
}

/** Causal transition labels stamped on committed `ReactiveRuntimeConfigSlice` snapshots. */
export type RuntimeConfigTransitionReason =
  | 'init'
  | 'location-changed'
  | 'server-switched'
  | 'device-context-changed'
  | 'overlay-applied'
  | 'overrides-updated'
  | 'reset';

/** Minimal structural view of the store's reactive runtime config slice. */
export interface RuntimeConfigSnapshotLike {
  readonly revision: number;
  readonly lastReason: string;
  readonly updatedAt: string;
  readonly deviceTargetId: string | null;
}

/** Store slice composing resolved env config, active backend route, and transition metadata. */
export interface ReactiveRuntimeConfigSlice extends RuntimeConfigSnapshotLike {
  readonly resolved: ResolvedClientEnvConfig<OpenClientEnvConfig>;
  readonly route: EnvBackendRouteResult;
  readonly signals: RuntimeEnvSignals;
  readonly activeProfile: ServerConnectionProfile | null;
  readonly deviceTargetId: string | null;
  readonly revision: number;
  readonly lastReason: RuntimeConfigTransitionReason;
  readonly updatedAt: string;
}

/** Optional `runtimeConfig` slice container accepted by RFC-001 selectors. */
export interface RuntimeConfigStateHolder {
  readonly runtimeConfig?: ReactiveRuntimeConfigSlice | null;
}

/** EventBus payload emitted whenever `ReactiveRuntimeConfigSlice` commits a new revision. */
export interface RuntimeConfigUpdatedDetail {
  readonly previous: ReactiveRuntimeConfigSlice | null;
  readonly current: ReactiveRuntimeConfigSlice;
  readonly reason: RuntimeConfigTransitionReason;
}

/** Root reactive store state schema shared across navigation, auth, catalog, playback, and settings. */
export interface ClientStateLike extends Record<string, unknown> {
  route: { path: string; params: Record<string, string>; query: Record<string, string> };
  session: {
    authenticated: boolean;
    userId: string | null;
    accountPlan: string;
    expired: boolean;
    user?: Record<string, unknown> | null;
    token?: string | null;
  };
  profiles: { items: Array<Record<string, unknown>>; activeProfileId: string | null };
  catalog: {
    hero: Record<string, unknown> | null;
    rails: Array<Record<string, unknown>>;
    selectedItem: Record<string, unknown> | null;
    searchResults: Array<Record<string, unknown>>;
    query: string;
    currentEpisode?: Record<string, unknown> | null;
  };
  watchlist: Array<{ id: string; [key: string]: unknown }>;
  watchHistory: Array<{ id: string; updatedAt?: number; [key: string]: unknown }>;
  playhead: { itemId: string | null; positionSec: number; durationSec: number; state: string };
  upNext: { item: Record<string, unknown> | null; countdownSec: number; visible: boolean };
  settings: {
    appLanguage: string;
    audioLanguage: string;
    subtitleLanguage: string;
    closedCaptions: boolean;
    matureContentEnabled: boolean;
    autoplayNext: boolean;
    textDirection: 'ltr' | 'rtl';
    [key: string]: unknown;
  };
  notifications: Array<{ id: string; [key: string]: unknown }>;
  activePanel: string | null;
  activeError: Record<string, unknown> | null;
  featureFlags: Record<string, unknown>;
  runtimeConfig?: RuntimeConfigSnapshotLike | null;
}
