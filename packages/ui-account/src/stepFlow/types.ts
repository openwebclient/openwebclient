import type { JellyfinAuthMethod } from './enums.ts';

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
  readonly probeServer: (serverUrl: string) => Promise<JellyfinProbeResult> | JellyfinProbeResult;
  readonly authenticatePassword: (input: {
    readonly serverUrl: string;
    readonly username: string;
    readonly password: string;
  }) => Promise<JellyfinAuthResult> | JellyfinAuthResult;
  readonly authenticateQuickConnect?: (input: { readonly serverUrl: string }) => Promise<JellyfinAuthResult> | JellyfinAuthResult;
  readonly onAuthenticated: (session: JellyfinAuthSession) => Promise<void> | void;
}
