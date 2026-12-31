import { toUserSafeError, type UserSafeError } from '@openwebclient/data-types/error';
import { isRecord } from '@openwebclient/primitives/guards';
import { mapProbeErrorToUserSafe } from './serverErrorMapper.ts';
import type { ConnectionStepPhase, ServerSwitchController } from './types.ts';

export { handleServerAuthEvent } from './lazySwitcherAuth.ts';

/** Inline `ERR-*` banner state synced into `<sbc-server-switcher>`. */
export interface SwitcherErrorBanner {
  readonly error: UserSafeError;
  readonly recoveryHint?: string;
  readonly showLanBridgeHint?: boolean;
}

/** Payload passed to `onAuthenticated` after password or QuickConnect sign-in succeeds. */
export interface AuthenticatedServerPayload {
  readonly serverUrl: string;
  readonly serverName: string;
  readonly user: { readonly id: string; readonly name?: string | null };
  readonly accessToken: string | null;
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
  readonly onAuthenticated?: (payload: AuthenticatedServerPayload) => Promise<void> | void;
}

const readDetail = (ev: Event): Record<string, unknown> => ('detail' in ev && isRecord(ev.detail) ? ev.detail : {});
const readStr = (obj: Record<string, unknown>, key: string): string => (typeof obj[key] === 'string' ? obj[key] : '');

const toBanner = (m: ReturnType<typeof mapProbeErrorToUserSafe>): SwitcherErrorBanner => ({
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
