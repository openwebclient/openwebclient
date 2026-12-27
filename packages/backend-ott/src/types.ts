import type { BackendUser } from '@openwebclient/backend-contract/types';

/** Mutable OAuth token and active profile state shared across Streaming OTT adapter domains. */
export interface StreamingOttState {
  accessToken: string | null;
  refreshToken: string | null;
  activeProfileId: string | null;
  currentUser: BackendUser | null;
}
