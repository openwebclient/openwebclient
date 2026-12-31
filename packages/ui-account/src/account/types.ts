import type { UserSafeError } from '@openwebclient/data-types/error';
import type { ConnectionStepPhase, ServerFlavor } from '../accountEnums.ts';

export type { ConnectionStepPhase, ServerFlavor };

/** Persisted media server connection record displayed by `SbcServerSwitcher`. */
export interface SavedServerRecord {
  id: string;
  name: string;
  url: string;
  targetUrl?: string;
  flavor?: ServerFlavor;
  version?: string;
}

/** Active QuickConnect 6-digit pairing session displayed inside `SbcServerSwitcher`. */
export interface QuickConnectUiState {
  code: string;
  secret: string;
  authenticated?: boolean;
}

/** Stepped connection & user-session status rendered by `SbcServerSwitcher`. */
export interface ServerConnectionStepState {
  readonly phase: ConnectionStepPhase;
  readonly serverName?: string | null;
  readonly serverUrl?: string | null;
  readonly username?: string | null;
  readonly latencyMs?: number | null;
}

/** Inline `ERR-AUTH-*` / `ERR-NET-*` banner payload rendered inside `SbcServerSwitcher`. */
export interface InlineErrorBannerState {
  readonly error: UserSafeError;
  readonly recoveryHint?: string;
  readonly showLanBridgeHint?: boolean;
}
