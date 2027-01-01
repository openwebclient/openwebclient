import type { ConnectionCopyTranslator } from './connectionCopy.ts';
import type { BackendDiLayer, JellyfinAuthMethod } from './enums.ts';

/** Authenticated session returned by a backend connection provider. */
export interface BackendConnectionSession {
  readonly serverUrl: string;
  readonly serverName: string;
  readonly user: { readonly id: string; readonly name: string };
  readonly accessToken: string;
}

/** Result returned by `BackendConnectionProviderSpec.probe`. */
export type BackendProbeResult =
  | { readonly ok: true; readonly serverName: string; readonly authMethods?: ReadonlyArray<string> }
  | { readonly ok: false; readonly error: string };

/** Result returned by `BackendConnectionProviderSpec.authenticate`. */
export type BackendAuthResult =
  | { readonly ok: true; readonly session: BackendConnectionSession }
  | { readonly ok: false; readonly error: string };

/** Extensible DI provider specification for `createBackendConnectionFlowPlugin`. */
export interface BackendConnectionProviderSpec {
  readonly id: string;
  readonly label: string;
  readonly layer: BackendDiLayer;
  readonly defaultUrl?: string;
  readonly requiresEndpoint?: boolean;
  readonly requiresAuth?: boolean;
  readonly authMethods?: ReadonlyArray<string>;
  readonly probe?: (serverUrl: string) => Promise<BackendProbeResult> | BackendProbeResult;
  readonly authenticate?: (input: {
    readonly serverUrl: string;
    readonly authMethod: string;
    readonly username: string;
    readonly password: string;
  }) => Promise<BackendAuthResult> | BackendAuthResult;
}

/** Completion payload emitted by `createBackendConnectionFlowPlugin.onComplete`. */
export interface BackendConnectionCompletion {
  readonly layer: BackendDiLayer;
  readonly providerId: string;
  readonly serverUrl: string;
  readonly serverName: string;
  readonly session: BackendConnectionSession | null;
}

/** Dependency injection contract for `createBackendConnectionFlowPlugin`. */
export interface BackendConnectionFlowOptions {
  readonly defaultLayer?: BackendDiLayer;
  readonly defaultServerUrl?: string;
  readonly providers?: ReadonlyArray<BackendConnectionProviderSpec>;
  readonly t?: ConnectionCopyTranslator;
  readonly onComplete: (result: BackendConnectionCompletion) => Promise<void> | void;
}

/** Authenticated Jellyfin session returned on Step 3 completion. */
export interface JellyfinAuthSession {
  readonly serverUrl: string;
  readonly serverName: string;
  readonly user: { readonly id: string; readonly name: string };
  readonly accessToken: string;
}

/** Result returned by `JellyfinAuthFlowOptions.probeServer`. */
export type JellyfinProbeResult =
  | { readonly ok: true; readonly serverName: string; readonly authMethods: ReadonlyArray<JellyfinAuthMethod> }
  | { readonly ok: false; readonly error: string };

/** Result returned by `authenticatePassword` or `authenticateQuickConnect`. */
export type JellyfinAuthResult =
  | { readonly ok: true; readonly session: JellyfinAuthSession }
  | { readonly ok: false; readonly error: string };

/** Dependency injection contract for `createJellyfinAuthFlowPlugin`. */
export interface JellyfinAuthFlowOptions {
  readonly defaultServerUrl?: string;
  readonly t?: ConnectionCopyTranslator;
  readonly probeServer: (serverUrl: string) => Promise<JellyfinProbeResult> | JellyfinProbeResult;
  readonly authenticatePassword: (input: {
    readonly serverUrl: string;
    readonly username: string;
    readonly password: string;
  }) => Promise<JellyfinAuthResult> | JellyfinAuthResult;
  readonly authenticateQuickConnect?: (input: { readonly serverUrl: string }) => Promise<JellyfinAuthResult> | JellyfinAuthResult;
  readonly onAuthenticated: (session: JellyfinAuthSession) => Promise<void> | void;
}
