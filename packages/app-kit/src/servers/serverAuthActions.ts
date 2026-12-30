import { toUserSafeError } from '@openwebclient/data-types/error';
import { createJellyfinBackendAdapter } from '@openwebclient/backend-jellyfin';
import type { MiddlewareFetchLike } from '@openwebclient/middleware/client';
import { normalizeOrigin } from '@openwebclient/middleware/protocol';
import { mapAuthErrorToUserSafe } from './serverErrorMapper.ts';
import type { ServerProfileStore } from './serverProfileStore.ts';
import type { QuickConnectPollResult, QuickConnectStartResult, ServerAuthResult, ServerAuthState } from './types.ts';

const INVALID_URL_MSG = 'Select or enter a valid http:// or https:// Jellyfin server URL.';

const invalidUrlError = () => ({
  ok: false as const,
  error: INVALID_URL_MSG,
  errorCode: 'ERR-NET-001' as const,
  userSafeError: toUserSafeError({ code: 'ERR-NET-001', message: INVALID_URL_MSG }),
});

/** Creates password and QuickConnect authentication actions wired to `@openwebclient/backend-jellyfin`. */
export const createServerAuthActions = (deps: {
  readonly store: ServerProfileStore;
  readonly fetchImpl?: MiddlewareFetchLike | null;
  readonly onNotify?: (message: string) => void;
  readonly onStateChange?: () => void;
}) => {
  let authState: ServerAuthState = { authenticated: false, serverUrl: null, user: null, quickConnect: null };

  const resolveAuthOrigin = (serverUrl?: string): string | null =>
    normalizeOrigin(serverUrl ?? deps.store.getActive()?.targetUrl ?? '');

  const createAuthClient = (origin: string) => {
    const customFetch = deps.fetchImpl;
    return createJellyfinBackendAdapter({
      serverUrl: origin,
      ...(customFetch ? { fetchImpl: (url, init) => customFetch(url, init) } : {}),
    }).auth;
  };

  const resetAuth = (serverUrl: string | null): void => {
    authState = { authenticated: false, serverUrl, user: null, quickConnect: null };
  };

  const signInWithPassword = async (input: {
    readonly serverUrl?: string;
    readonly username: string;
    readonly password?: string;
  }): Promise<ServerAuthResult> => {
    const origin = resolveAuthOrigin(input.serverUrl);
    if (!origin) return invalidUrlError();

    try {
      const res = await createAuthClient(origin).signInWithPassword({
        username: input.username,
        ...(input.password !== undefined ? { password: input.password } : {}),
      });
      authState = { authenticated: true, serverUrl: origin, user: res.user, quickConnect: null };
      deps.onNotify?.(`Signed in to ${origin} as ${res.user.name ?? input.username}.`);
      deps.onStateChange?.();
      return { ok: true, user: res.user, accessToken: res.accessToken };
    } catch (err) {
      const mapped = mapAuthErrorToUserSafe(err, 'Jellyfin sign-in failed.');
      return { ok: false, error: mapped.userSafeError.message, errorCode: mapped.code, userSafeError: mapped.userSafeError };
    }
  };

  const startQuickConnect = async (input: { readonly serverUrl?: string } = {}): Promise<QuickConnectStartResult> => {
    const origin = resolveAuthOrigin(input.serverUrl);
    if (!origin) return invalidUrlError();

    try {
      const res = await createAuthClient(origin).initiateQuickConnect();
      if (!res.code || !res.secret) {
        const msg = 'QuickConnect is not enabled on this server.';
        return { ok: false, error: msg, errorCode: 'ERR-AUTH-002', userSafeError: toUserSafeError({ code: 'ERR-AUTH-002', message: msg }) };
      }

      authState = { ...authState, serverUrl: origin, quickConnect: { code: res.code, secret: res.secret } };
      deps.onStateChange?.();
      return { ok: true, code: res.code, secret: res.secret };
    } catch (err) {
      const mapped = mapAuthErrorToUserSafe(err, 'Failed to start QuickConnect.');
      return { ok: false, error: mapped.userSafeError.message, errorCode: mapped.code, userSafeError: mapped.userSafeError };
    }
  };

  const pollQuickConnect = async (input: {
    readonly serverUrl?: string;
    readonly secret: string;
  }): Promise<QuickConnectPollResult> => {
    const origin = resolveAuthOrigin(input.serverUrl);
    if (!origin) return { ...invalidUrlError(), authenticated: false };

    try {
      const res = await createAuthClient(origin).pollQuickConnect(input.secret);
      if (!res.authenticated || !res.user) return { ok: true, authenticated: false };

      authState = { authenticated: true, serverUrl: origin, user: res.user, quickConnect: null };
      deps.onNotify?.(`QuickConnect signed in as ${res.user.name ?? 'User'}.`);
      deps.onStateChange?.();
      return { ok: true, authenticated: true, user: res.user, accessToken: res.accessToken ?? null };
    } catch (err) {
      const mapped = mapAuthErrorToUserSafe(err, 'QuickConnect verification failed.');
      return { ok: false, authenticated: false, error: mapped.userSafeError.message, errorCode: mapped.code, userSafeError: mapped.userSafeError };
    }
  };

  return { getAuthState: () => authState, resetAuth, signInWithPassword, startQuickConnect, pollQuickConnect };
};
