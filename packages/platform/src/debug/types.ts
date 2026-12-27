/** Read-only application metadata returned by `getAppInfo()`. */
export interface DebugAppInfo {
  readonly appName: string;
  readonly version: string;
  readonly commitSha: string;
  readonly inspectorVersion: '1.0';
}

/** Single method entry returned by `help()`. */
export interface DebugHelpEntry {
  readonly method: string;
  readonly description: string;
}

/** Listener invoked with redacted state snapshots when `allowMutations` is enabled. */
export type DebugStateListener = (snapshot: unknown) => void;

/** Options for installing the redacted console debug inspector. */
export interface DebugInspectorOptions {
  readonly appName?: string | undefined;
  readonly version?: string | undefined;
  readonly commitSha?: string | undefined;
  readonly enabled?: boolean | undefined;
  readonly allowMutations?: boolean | undefined;
  readonly constrained?: boolean | undefined;
  readonly maxActionHistory?: number | undefined;
  readonly globalKey?: string | undefined;
  readonly runtimeGlobal?: object | null | undefined;
  readonly extraSensitiveKeys?: readonly string[] | undefined;
  readonly getStoreState?: (() => unknown) | undefined;
  readonly getPlayerState?: (() => unknown) | undefined;
  readonly getDeviceState?: (() => unknown) | undefined;
  readonly getFlagsState?: (() => unknown) | undefined;
  readonly dispatch?: ((action: unknown) => unknown) | undefined;
  readonly subscribe?: ((listener: DebugStateListener) => () => void) | undefined;
}

/** Versioned, frozen console debug inspector attached to `globalThis.__OPENCLIENT_DEBUG__`. */
export interface DebugInspectorApi {
  readonly version: '1.0';
  getAppInfo(): DebugAppInfo;
  getStore(): unknown;
  getAppState(): unknown;
  getSlice(key: string): unknown;
  getPlayer(): unknown;
  getDevice(): unknown;
  getFlags(): unknown;
  help(): readonly DebugHelpEntry[];
  subscribe(listener: DebugStateListener): () => void;
  recentActions(limit?: number): readonly unknown[];
  dispatch(action: unknown): unknown;
}

/** Handle returned by `installDebugInspector()`. */
export interface DebugInspectorHandle {
  readonly api: DebugInspectorApi | null;
  recordAction(action: unknown): void;
  uninstall(): void;
}
