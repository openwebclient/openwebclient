import type { BackendUser, JsonHttpRequest, ProfileRecord } from '@openwebclient/data-types/backend';
import {
  DEFAULT_PROBE_TIMEOUT_MS,
  probeServerReachability,
  type FetchLike,
  type ReachabilityProbeResult,
} from '@openwebclient/transport';

/** Mutable authentication session state shared across Jellyfin REST domain factories. */
export interface JellyfinAdapterState {
  accessToken: string | null;
  userId: string | null;
  currentUser: BackendUser | null;
}

interface JellyfinAuthResponse {
  AccessToken?: string;
  User?: { Id?: string; Name?: string; Policy?: { IsAdministrator?: boolean } };
}

/** Result returned by password or Quick Connect authentication calls. */
export interface JellyfinAuthResult {
  readonly authenticated: true;
  readonly user: BackendUser;
  readonly accessToken: string | null;
}

/** Result returned by `pollQuickConnect` (preserving optional fields across pending/authed states). */
export interface JellyfinQuickConnectPollResult {
  readonly authenticated: boolean;
  readonly user?: BackendUser;
  readonly accessToken?: string | null;
  readonly secret?: string;
}

const applyAuthResponse = (
  state: JellyfinAdapterState,
  data: JellyfinAuthResponse,
  fallbackName: string,
): JellyfinAuthResult => {
  state.accessToken = data.AccessToken ?? null;
  state.userId = data.User?.Id || 'jf-user-1';
  state.currentUser = {
    id: state.userId,
    name: data.User?.Name || fallbackName,
    isAdmin: Boolean(data.User?.Policy?.IsAdministrator),
  };

  return { authenticated: true, user: state.currentUser, accessToken: state.accessToken };
};

/** Creates the Jellyfin `auth` (password + Quick Connect lifecycle) and `profiles` domain slices. */
export const createJellyfinAuthAndProfiles = ({
  request,
  state,
  origin,
  fetchImpl = typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
  fetchImpl?: FetchLike | null;
}) => {
  const authenticateWithQuickConnect = async (secret: string): Promise<JellyfinAuthResult> => {
    const data = await request<JellyfinAuthResponse>('POST', '/Users/AuthenticateWithQuickConnect', {
      body: { Secret: secret },
    });
    return applyAuthResponse(state, data, 'QuickConnect User');
  };

  const auth = {
    getSession: () => ({
      authenticated: Boolean(state.accessToken),
      accessToken: state.accessToken,
      user: state.currentUser,
      userId: state.userId,
      serverUrl: origin,
    }),
    async discoverServer() {
      return request('GET', '/System/Info/Public');
    },
    async probeReachability({
      timeoutMs = DEFAULT_PROBE_TIMEOUT_MS,
      signal,
    }: { timeoutMs?: number; signal?: AbortSignal } = {}): Promise<ReachabilityProbeResult> {
      return probeServerReachability({
        origin,
        pathname: '/System/Info/Public',
        fetchImpl,
        timeoutMs,
        ...(signal ? { signal } : {}),
      });
    },
    async signInWithPassword({ username, email, password }: { username?: string; email?: string; password?: string }) {
      const data = await request<JellyfinAuthResponse>('POST', '/Users/AuthenticateByName', {
        body: { Username: username || email, Pw: password },
      });
      return applyAuthResponse(state, data, username || email || 'User');
    },
    async initiateQuickConnect() {
      const data = await request<{ Code?: string; Secret?: string; Authenticated?: boolean }>('POST', '/QuickConnect/Initiate');
      return { code: data.Code ?? '', secret: data.Secret ?? '', authenticated: Boolean(data.Authenticated) };
    },
    authenticateWithQuickConnect,
    async pollQuickConnect(secret: string, { autoAuthenticate = true }: { autoAuthenticate?: boolean } = {}): Promise<JellyfinQuickConnectPollResult> {
      const status = await request<{ Authenticated?: boolean }>('GET', '/QuickConnect/Connect', { query: { secret } });
      if (!status?.Authenticated) return { authenticated: false };
      if (!autoAuthenticate) return { authenticated: true, secret };
      return authenticateWithQuickConnect(secret);
    },
    async signOut() {
      let revokedUpstream = true;
      if (state.accessToken) {
        try {
          await request('POST', '/Sessions/Logout');
        } catch {
          revokedUpstream = false;
        }
      }

      state.accessToken = null;
      state.userId = null;
      state.currentUser = null;
      return { authenticated: false, revokedUpstream };
    },
  };

  const profiles = {
    async list(): Promise<ProfileRecord[]> {
      return state.currentUser
        ? [{ id: state.currentUser.id, ...(state.currentUser.name !== undefined ? { name: state.currentUser.name } : {}), maturity: 'Server Policy' }]
        : [];
    },
    async select(profileId: string) { return { activeProfileId: profileId }; },
    async upsert(profile: ProfileRecord) { return profile; },
    async remove(_profileId?: string) {
      throw new Error('Jellyfin manages users via server accounts rather than sub-profiles.');
    },
  };

  return { auth, profiles };
};
