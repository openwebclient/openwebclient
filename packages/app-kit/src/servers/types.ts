import type { ErrorTaxonomyCode, UserSafeError } from '@openwebclient/data-types/error';

/** Minimal storage interface decoupled from `localStorage` for SSR and unit tests. */
export interface ServerConnectionStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Provider flavor supported by multi-server stores across OpenClient apps. */
export type ServerProviderFlavor = 'jellyfin' | 'ott' | 'peertube' | 'custom';

/** Unified runtime server profile persisted without exposing credential secrets in summaries. */
export interface ManagedServerProfile {
  readonly id: string;
  readonly name: string;
  readonly targetUrl: string;
  readonly gatewayUrl?: string;
  readonly mode: 'direct' | 'gateway';
  readonly flavor: ServerProviderFlavor;
  readonly userId?: string | null;
  readonly username?: string | null;
  readonly accessToken?: string | null;
  readonly serverVersion?: string;
  readonly connectedAt?: number;
  readonly defaultThemeId?: string;
  readonly defaultDisplayMode?: string;
  readonly autoApplyPresentation?: boolean;
}

/** Secret-free server connection summary safe for UI status badges, devtools, and telemetry. */
export interface RedactedServerSummary {
  readonly connected: boolean;
  readonly activeId: string | null;
  readonly serverUrl: string | null;
  readonly serverName: string | null;
  readonly mode: 'direct' | 'gateway' | null;
  readonly flavor: ServerProviderFlavor | null;
  readonly userId: string | null;
  readonly username: string | null;
}

/** Diagnostic error codes classified when probing an upstream media server or gateway. */
export type ServerProbeErrorCode = 'INVALID_URL' | 'MIXED_CONTENT' | 'CORS_OR_PNA_BLOCKED' | 'TIMEOUT' | 'HTTP_ERROR';

/** Explicit stepped connection & authentication lifecycle phase for server UIs. */
export type ConnectionStepPhase = 'disconnected' | 'probing' | 'connected' | 'authenticating' | 'authenticated';

/** Structured health/discovery result returned by `probeServerHealth`. */
export interface ServerProbeResult {
  readonly ok: boolean;
  readonly serverUrl: string;
  readonly serverName?: string;
  readonly version?: string;
  readonly latencyMs: number;
  readonly errorCode?: ServerProbeErrorCode;
  readonly taxonomyCode?: ErrorTaxonomyCode;
  readonly userSafeError?: UserSafeError;
  readonly message: string;
}

/** Inputs for registering or updating a custom server profile. */
export interface SaveCustomServerInput {
  readonly name: string;
  readonly targetUrl: string;
  readonly gatewayUrl?: string;
  readonly flavor: 'jellyfin' | 'ott';
}

/** Authenticated user summary returned by server switcher auth flows. */
export interface ServerAuthUser {
  readonly id: string;
  readonly name?: string;
  readonly isAdmin?: boolean;
}

/** Structured result returned by password sign-in on `ServerSwitchController`. */
export interface ServerAuthResult {
  readonly ok: boolean;
  readonly user?: ServerAuthUser;
  readonly accessToken?: string | null;
  readonly error?: string;
  readonly errorCode?: ErrorTaxonomyCode;
  readonly userSafeError?: UserSafeError;
}

/** Structured result returned by initiating QuickConnect on `ServerSwitchController`. */
export interface QuickConnectStartResult {
  readonly ok: boolean;
  readonly code?: string;
  readonly secret?: string;
  readonly error?: string;
  readonly errorCode?: ErrorTaxonomyCode;
  readonly userSafeError?: UserSafeError;
}

/** Structured result returned by polling QuickConnect on `ServerSwitchController`. */
export interface QuickConnectPollResult {
  readonly ok: boolean;
  readonly authenticated: boolean;
  readonly user?: ServerAuthUser;
  readonly accessToken?: string | null;
  readonly error?: string;
  readonly errorCode?: ErrorTaxonomyCode;
  readonly userSafeError?: UserSafeError;
}

/** Current authentication and QuickConnect state tracked by `ServerSwitchController`. */
export interface ServerAuthState {
  readonly authenticated: boolean;
  readonly serverUrl: string | null;
  readonly user: ServerAuthUser | null;
  readonly quickConnect: { readonly code: string; readonly secret: string } | null;
}

/** Runtime server switcher controller coordinating profile store, gateway probes, auth, and flavor sync. */
export interface ServerSwitchController {
  readonly store: {
    list(): readonly import('@openwebclient/middleware/protocol').ServerProfileEntry[];
    getActive(): import('@openwebclient/middleware/protocol').ServerProfileEntry | null;
    getNegotiation(): import('@openwebclient/middleware/protocol').CapabilityNegotiationResult | null;
    upsert(entry: import('@openwebclient/middleware/protocol').ServerProfileEntry): import('@openwebclient/middleware/protocol').ServerProfileEntry;
    remove(serverId: string): boolean;
    switchServer(serverId: string): import('@openwebclient/middleware/client').MiddlewareServerSwitchEventDetail | null;
    createClient(fetchImpl?: import('@openwebclient/middleware/client').MiddlewareFetchLike | null): import('@openwebclient/middleware/client').MiddlewareClient | null;
    subscribe(listener: import('@openwebclient/middleware/client').ServerSwitchListener): () => void;
  };
  getSummary(): string;
  getProbeStatus(): string;
  getAuthState(): ServerAuthState;
  listProfiles(): readonly import('@openwebclient/middleware/protocol').ServerProfileEntry[];
  getActiveProfile(): import('@openwebclient/middleware/protocol').ServerProfileEntry | null;
  getNegotiation(): import('@openwebclient/middleware/protocol').CapabilityNegotiationResult | null;
  selectServer(serverId: string): Promise<boolean>;
  saveCustomServer(input: SaveCustomServerInput): Promise<{ readonly ok: boolean; readonly error?: string }>;
  removeServer(serverId: string): boolean;
  probeActiveGateway(): Promise<{ readonly ok: boolean; readonly message: string }>;
  signInWithPassword(input: {
    readonly serverUrl?: string;
    readonly username: string;
    readonly password?: string;
  }): Promise<ServerAuthResult>;
  startQuickConnect(input?: { readonly serverUrl?: string }): Promise<QuickConnectStartResult>;
  pollQuickConnect(input: { readonly serverUrl?: string; readonly secret: string }): Promise<QuickConnectPollResult>;
}
