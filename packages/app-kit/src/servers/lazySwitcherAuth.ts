import { toUserSafeError } from '@openwebclient/data-types/error';
import { isRecord } from '@openwebclient/primitives/guards';
import type { AuthenticatedServerPayload, SwitcherHostState } from './lazySwitcherHandlers.ts';
import { mapAuthErrorToUserSafe } from './serverErrorMapper.ts';

const readDetail = (ev: Event): Record<string, unknown> => ('detail' in ev && isRecord(ev.detail) ? ev.detail : {});
const readStr = (obj: Record<string, unknown>, key: string): string => (typeof obj[key] === 'string' ? obj[key] : '');

const runAuth = <T extends { readonly ok: boolean; readonly error?: string }>(
  entry: SwitcherHostState,
  busyMsg: string,
  refresh: () => void,
  task: Promise<T>,
  onResult: (res: T) => {
    readonly feedback: string;
    readonly authenticated: boolean;
    readonly payload?: AuthenticatedServerPayload;
  },
): void => {
  entry.busy = true;
  entry.phase = 'authenticating';
  entry.errorBanner = null;
  entry.feedback = busyMsg;
  refresh();

  void task.then(async (res) => {
    entry.busy = false;
    const outcome = onResult(res);
    entry.feedback = outcome.feedback;
    entry.phase = outcome.authenticated ? 'authenticated' : entry.ctrl.getActiveProfile() ? 'connected' : 'disconnected';
    entry.errorBanner = outcome.authenticated || res.ok
      ? null
      : (() => {
          const m = mapAuthErrorToUserSafe(new Error(res.error ?? 'Authentication failed.'), 'Authentication failed.');
          return { error: m.userSafeError, showLanBridgeHint: m.showLanBridgeHint, ...(m.recoveryHint ? { recoveryHint: m.recoveryHint } : {}) };
        })();
    refresh();

    if (outcome.authenticated && outcome.payload && entry.onAuthenticated) {
      try {
        await entry.onAuthenticated(outcome.payload);
      } catch (err) {
        const msg = err instanceof Error && err.message ? err.message : 'Failed to load live Jellyfin catalog.';
        entry.feedback = msg;
        entry.errorBanner = { error: toUserSafeError({ code: 'ERR-NET-001', message: msg }) };
        refresh();
      }
    }
  });
};

/** Handles `sbc-server-auth` events (`password`, `quick-connect-start`, `quick-connect-poll`). */
export const handleServerAuthEvent = (entry: SwitcherHostState, ev: Event, refresh: () => void): void => {
  const d = readDetail(ev);
  const mode = readStr(d, 'mode');
  const serverUrl = readStr(d, 'serverUrl');

  const resolvePayload = (r: {
    readonly user?: { readonly id: string; readonly name?: string };
    readonly accessToken?: string | null;
  }): AuthenticatedServerPayload => {
    const active = entry.ctrl.getActiveProfile();
    const resolvedUrl = serverUrl || entry.ctrl.getAuthState().serverUrl || active?.targetUrl || '';
    const resolvedUser = r.user ?? entry.ctrl.getAuthState().user ?? { id: 'jf-user-1', name: 'User' };
    return {
      serverUrl: resolvedUrl,
      serverName: active?.name ?? (resolvedUrl || 'Jellyfin'),
      user: { id: resolvedUser.id, ...(resolvedUser.name !== undefined ? { name: resolvedUser.name } : {}) },
      accessToken: r.accessToken ?? null,
    };
  };

  if (mode === 'password') {
    const username = readStr(d, 'username');
    runAuth(entry, 'Signing in to Jellyfin…', refresh, entry.ctrl.signInWithPassword({ ...(serverUrl ? { serverUrl } : {}), username, password: readStr(d, 'password') }),
      (r) => ({
        authenticated: r.ok,
        feedback: r.ok ? `Signed in as ${r.user?.name ?? username}.` : (r.error ?? 'Sign-in failed.'),
        ...(r.ok ? { payload: resolvePayload(r) } : {}),
      }));
  } else if (mode === 'quick-connect-start') {
    runAuth(entry, 'Starting QuickConnect…', refresh, entry.ctrl.startQuickConnect(serverUrl ? { serverUrl } : {}),
      (r) => ({ authenticated: false, feedback: r.ok ? `QuickConnect code ${r.code ?? ''} ready.` : (r.error ?? 'QuickConnect failed.') }));
  } else if (mode === 'quick-connect-poll') {
    runAuth(entry, 'Verifying QuickConnect…', refresh, entry.ctrl.pollQuickConnect({ ...(serverUrl ? { serverUrl } : {}), secret: readStr(d, 'secret') }),
      (r) => {
        const authenticated = Boolean(r.ok && r.authenticated);
        return {
          authenticated,
          feedback: authenticated ? `Signed in as ${r.user?.name ?? 'User'}.` : (r.error ?? 'QuickConnect not approved yet.'),
          ...(authenticated ? { payload: resolvePayload(r) } : {}),
        };
      });
  }
};
