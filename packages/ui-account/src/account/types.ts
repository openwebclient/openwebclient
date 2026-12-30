/** Persisted media server connection record displayed by `SbcServerSwitcher`. */
export interface SavedServerRecord {
  id: string;
  name: string;
  url: string;
  targetUrl?: string;
  flavor?: 'jellyfin' | 'ott';
  version?: string;
}

/** Active QuickConnect 6-digit pairing session displayed inside `SbcServerSwitcher`. */
export interface QuickConnectUiState {
  code: string;
  secret: string;
  authenticated?: boolean;
}
