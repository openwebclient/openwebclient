import { toUserSafeError, type UserSafeError } from '@openwebclient/data-types/error';
import { isRecord } from '@openwebclient/primitives/guards';
import { mapAuthErrorToUserSafe, mapProbeErrorToUserSafe } from './serverErrorMapper.ts';
import type { ConnectionStepPhase, ServerSwitchController } from './types.ts';

/** Inline `ERR-*` banner state synced into `<sbc-server-switcher>`. */
export interface SwitcherErrorBanner {
  readonly error: UserSafeError;
  readonly recoveryHint?: string;
  readonly showLanBridgeHint?: boolean;
}

/** Mutable per-host state for `lazyServerSwitcher`. */
export interface SwitcherHostState {
  readonly ctrl: Pick<
    ServerSwitchController,
    'getActiveProfile' | 'getAuthState' | 'probeActiveGateway' | 'selectServer' | 'removeServer' | 'saveCustomServer' | 'signInWithPassword' | 'startQuickConnect' | 'pollQuickConnect'
  >;
  busy: boolean;
  probing: boolean;
  feedback: string;
  phase: ConnectionStepPhase;
  errorBanner: SwitcherErrorBanner | null;
}

const readDetail = (ev: Event): Record<string, unknown> => ('detail' in ev && isRecord(ev.detail) ? ev.detail : {});
const readStr = (obj: Record<string, unknown>, key: string): string => (typeof obj[key] === 'string' ? obj[key] : '');

const toBanner = (m: ReturnType<typeof mapAuthErrorToUserSafe>): SwitcherErrorBanner => ({
  error: m.userSafeError, showLanBridgeHint: m.showLanBridgeHint, ...(m.recoveryHint ? { recoveryHint: m.recoveryHint } : {}),
});

/** Probes the active server gateway and transitions `entry.phase` + `entry.errorBanner`. */
export const probeActiveServerEntry = async (entry: SwitcherHostState, refresh: () => void): Promise<void> => {
  entry.probing = true;
  entry.phase = 'probing';
  entry.errorBanner = null;
  entry.feedback = 'Probing server reachability…';
  refresh();

  try {
    const probe = await entry.ctrl.probeActiveGateway();
    entry.probing = false;
    entry.phase = probe.ok ? (entry.ctrl.getAuthState().authenticated ? 'authenticated' : 'connected') : 'disconnected';
    entry.feedback = probe.message;
    entry.errorBanner = probe.ok ? null : toBanner(mapProbeErrorToUserSafe('HTTP_ERROR', probe.message));
  } catch (err) {
    entry.probing = false;
    entry.phase = 'disconnected';
    const m = mapProbeErrorToUserSafe('TIMEOUT', err instanceof Error && err.message ? err.message : 'Server probe failed.');
    entry.errorBanner = { ...toBanner(m), showLanBridgeHint: true };
    entry.feedback = m.userSafeError.message;
  }
  refresh();
};

/** Handles `sbc-server-action` events (`connect`, `remove`, `add`, `demo-mode`). */
export const handleServerActionEvent = (entry: SwitcherHostState, ev: Event, refresh: () => void): void => {
  const d = readDetail(ev);
  const action = readStr(d, 'action');
  const serverId = readStr(d, 'serverId');
  const url = readStr(d, 'url');

  if (action === 'connect' && serverId) {
    entry.probing = true;
    entry.phase = 'probing';
    entry.errorBanner = null;
    refresh();

    void entry.ctrl.selectServer(serverId).then((ok) => {
      if (!ok || serverId === 'demo-jellyfin') {
        entry.probing = false;
        entry.phase = ok ? 'connected' : 'disconnected';
        entry.feedback = '';
        refresh();
        return;
      }
      void probeActiveServerEntry(entry, refresh);
    });
  } else if (action === 'remove' && serverId) {
    entry.ctrl.removeServer(serverId);
    entry.errorBanner = null;
    entry.feedback = '';
    entry.phase = entry.ctrl.getActiveProfile() ? 'connected' : 'disconnected';
    refresh();
  } else if (action === 'add' && url) {
    entry.probing = true;
    entry.phase = 'probing';
    entry.errorBanner = null;
    refresh();

    void entry.ctrl.saveCustomServer({ name: url, targetUrl: url, flavor: 'jellyfin' }).then((res) => {
      if (res.ok) { entry.feedback = `Saved server ${url}.`; void probeActiveServerEntry(entry, refresh); return; }
      entry.probing = false;
      entry.phase = 'disconnected';
      entry.feedback = res.error ?? 'Failed to save server.';
      entry.errorBanner = { error: toUserSafeError({ code: 'ERR-NET-001', message: entry.feedback }), showLanBridgeHint: true };
      refresh();
    });
  } else if (action === 'demo-mode') {
    void entry.ctrl.selectServer('demo-jellyfin').then(() => { entry.errorBanner = null; entry.phase = 'connected'; entry.feedback = ''; refresh(); });
  }
};

const runAuth = <T extends { readonly ok: boolean; readonly error?: string }>(
  entry: SwitcherHostState, busyMsg: string, refresh: () => void, task: Promise<T>,
  onResult: (res: T) => { readonly feedback: string; readonly authenticated: boolean },
): void => {
  entry.busy = true;
  entry.phase = 'authenticating';
  entry.errorBanner = null;
  entry.feedback = busyMsg;
  refresh();

  void task.then((res) => {
    entry.busy = false;
    const outcome = onResult(res);
    entry.feedback = outcome.feedback;
    entry.phase = outcome.authenticated ? 'authenticated' : entry.ctrl.getActiveProfile() ? 'connected' : 'disconnected';
    entry.errorBanner = outcome.authenticated || res.ok ? null : toBanner(mapAuthErrorToUserSafe(new Error(res.error ?? 'Authentication failed.'), 'Authentication failed.'));
    refresh();
  });
};

/** Handles `sbc-server-auth` events (`password`, `quick-connect-start`, `quick-connect-poll`). */
export const handleServerAuthEvent = (entry: SwitcherHostState, ev: Event, refresh: () => void): void => {
  const d = readDetail(ev);
  const mode = readStr(d, 'mode');
  const serverUrl = readStr(d, 'serverUrl');

  if (mode === 'password') {
    const username = readStr(d, 'username');
    runAuth(entry, 'Signing in to Jellyfin…', refresh, entry.ctrl.signInWithPassword({ ...(serverUrl ? { serverUrl } : {}), username, password: readStr(d, 'password') }),
      (r) => ({ authenticated: r.ok, feedback: r.ok ? `Signed in as ${r.user?.name ?? username}.` : (r.error ?? 'Sign-in failed.') }));
  } else if (mode === 'quick-connect-start') {
    runAuth(entry, 'Starting QuickConnect…', refresh, entry.ctrl.startQuickConnect(serverUrl ? { serverUrl } : {}),
      (r) => ({ authenticated: false, feedback: r.ok ? `QuickConnect code ${r.code ?? ''} ready.` : (r.error ?? 'QuickConnect failed.') }));
  } else if (mode === 'quick-connect-poll') {
    runAuth(entry, 'Verifying QuickConnect…', refresh, entry.ctrl.pollQuickConnect({ ...(serverUrl ? { serverUrl } : {}), secret: readStr(d, 'secret') }),
      (r) => ({ authenticated: Boolean(r.ok && r.authenticated), feedback: r.ok && r.authenticated ? `Signed in as ${r.user?.name ?? 'User'}.` : (r.error ?? 'QuickConnect not approved yet.') }));
  }
};
