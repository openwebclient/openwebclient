import { createJellyfinBackendAdapter } from '@openwebclient/backend-jellyfin';
import type { MiddlewareFetchLike } from '@openwebclient/middleware/client';
import { normalizeOrigin } from '@openwebclient/middleware/protocol';
import type { ServerProfileStore } from './serverProfileStore.ts';
import type {
  QuickConnectPollResult,
  QuickConnectStartResult,
  ServerAuthResult,
  ServerAuthState,
} from './types.ts';

const INVALID_URL_MSG = 'Select or enter a valid http:// or https:// Jellyfin server URL.';

const toErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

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
    if (!origin) return { ok: false, error: INVALID_URL_MSG };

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
      return { ok: false, error: toErrorMessage(err, 'Jellyfin sign-in failed.') };
    }
  };

  const startQuickConnect = async (input: { readonly serverUrl?: string } = {}): Promise<QuickConnectStartResult> => {
    const origin = resolveAuthOrigin(input.serverUrl);
    if (!origin) return { ok: false, error: INVALID_URL_MSG };

    try {
      const res = await createAuthClient(origin).initiateQuickConnect();
      if (!res.code || !res.secret) return { ok: false, error: 'QuickConnect is not enabled on this server.' };

      authState = { ...authState, serverUrl: origin, quickConnect: { code: res.code, secret: res.secret } };
      deps.onStateChange?.();
      return { ok: true, code: res.code, secret: res.secret };
    } catch (err) {
      return { ok: false, error: toErrorMessage(err, 'Failed to start QuickConnect.') };
    }
  };

  const pollQuickConnect = async (input: {
    readonly serverUrl?: string;
    readonly secret: string;
  }): Promise<QuickConnectPollResult> => {
    const origin = resolveAuthOrigin(input.serverUrl);
    if (!origin) return { ok: false, authenticated: false, error: INVALID_URL_MSG };

    try {
      const res = await createAuthClient(origin).pollQuickConnect(input.secret);
      if (!res.authenticated || !res.user) return { ok: true, authenticated: false };

      authState = { authenticated: true, serverUrl: origin, user: res.user, quickConnect: null };
      deps.onNotify?.(`QuickConnect signed in as ${res.user.name ?? 'User'}.`);
      deps.onStateChange?.();
      return { ok: true, authenticated: true, user: res.user, accessToken: res.accessToken ?? null };
    } catch (err) {
      return { ok: false, authenticated: false, error: toErrorMessage(err, 'QuickConnect verification failed.') };
    }
  };

  return {
    getAuthState: () => authState,
    resetAuth,
    signInWithPassword,
    startQuickConnect,
    pollQuickConnect,
  };
};
