import { ensureSharedChildEl } from '@openwebclient/app-kit/views/dom';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import { isRecord } from '@openwebclient/primitives/guards';
import type { SbcServerSwitcher } from '@openwebclient/ui-account';
import type { ServerSwitchController, ServerSwitchControllerDeps } from '../../features/servers/index.ts';

/** Dependencies for lazy-loading the Workbench `<sbc-server-switcher>` element. */
export interface LazyServerSwitcherDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly applyBackendFlavor: (flavor: string, persist?: boolean) => Promise<void>;
  readonly onSummaryChange: (summary: string) => void;
  readonly renderState: () => void;
  readonly loadControllerModule?: () => Promise<{
    createServerSwitchController: (deps?: ServerSwitchControllerDeps) => ServerSwitchController;
  }>;
}

interface HostSwitcherEntry {
  ctrl: ServerSwitchController;
  el: SbcServerSwitcher;
  busy: boolean;
  feedback: string;
}

const readDetail = (ev: Event): Record<string, unknown> =>
  'detail' in ev && isRecord(ev.detail) ? ev.detail : {};

const readStr = (obj: Record<string, unknown>, key: string): string =>
  typeof obj[key] === 'string' ? obj[key] : '';

const syncSwitcher = (entry: HostSwitcherEntry, onSummaryChange: (s: string) => void): void => {
  const { ctrl, el } = entry;
  const active = ctrl.getActiveProfile();
  const neg = ctrl.getNegotiation();

  el.servers = ctrl.listProfiles().map((p) => ({
    id: p.id,
    name: p.name,
    url: p.gatewayUrl ? `${p.targetUrl} via ${p.gatewayUrl}` : p.targetUrl,
    targetUrl: p.targetUrl,
    flavor: p.flavor,
  }));

  el.activeServerId = active?.id ?? null;
  el.quickConnectState = ctrl.getAuthState().quickConnect;
  el.authBusy = entry.busy;
  el.statusMessage = entry.feedback || (neg ? `${neg.mode} mode · ${neg.reason}` : '');
  onSummaryChange(ctrl.getSummary());
};

const handleAction = (entry: HostSwitcherEntry, ev: Event, refresh: () => void): void => {
  const d = readDetail(ev);
  const action = readStr(d, 'action');
  const serverId = readStr(d, 'serverId');
  const url = readStr(d, 'url');

  if (action === 'connect' && serverId) {
    void entry.ctrl.selectServer(serverId).then(() => { entry.feedback = ''; refresh(); });
  } else if (action === 'remove' && serverId) {
    entry.ctrl.removeServer(serverId);
    entry.feedback = '';
    refresh();
  } else if (action === 'add' && url) {
    void entry.ctrl.saveCustomServer({ name: url, targetUrl: url, flavor: 'jellyfin' }).then((res) => {
      entry.feedback = res.ok ? `Saved server ${url}.` : (res.error ?? 'Failed to save server.');
      refresh();
    });
  } else if (action === 'demo-mode') {
    void entry.ctrl.selectServer('demo-jellyfin').then(() => { entry.feedback = ''; refresh(); });
  }
};

const runAuth = <T>(
  entry: HostSwitcherEntry,
  busyMsg: string,
  refresh: () => void,
  task: Promise<T>,
  formatFeedback: (res: T) => string,
): void => {
  entry.busy = true;
  entry.feedback = busyMsg;
  refresh();

  void task.then((res) => {
    entry.busy = false;
    entry.feedback = formatFeedback(res);
    refresh();
  });
};

const handleAuth = (entry: HostSwitcherEntry, ev: Event, refresh: () => void): void => {
  const d = readDetail(ev);
  const mode = readStr(d, 'mode');
  const serverUrl = readStr(d, 'serverUrl');

  if (mode === 'password') {
    const username = readStr(d, 'username');
    const task = entry.ctrl.signInWithPassword({ ...(serverUrl ? { serverUrl } : {}), username, password: readStr(d, 'password') });
    runAuth(entry, 'Signing in to Jellyfin…', refresh, task, (r) => (r.ok ? `Signed in as ${r.user?.name ?? username}.` : (r.error ?? 'Sign-in failed.')));
  } else if (mode === 'quick-connect-start') {
    const task = entry.ctrl.startQuickConnect(serverUrl ? { serverUrl } : {});
    runAuth(entry, 'Starting QuickConnect…', refresh, task, (r) => (r.ok ? `QuickConnect code ${r.code ?? ''} ready.` : (r.error ?? 'QuickConnect failed.')));
  } else if (mode === 'quick-connect-poll') {
    const task = entry.ctrl.pollQuickConnect({ ...(serverUrl ? { serverUrl } : {}), secret: readStr(d, 'secret') });
    runAuth(entry, 'Verifying QuickConnect…', refresh, task, (r) => (r.ok && r.authenticated ? `Signed in as ${r.user?.name ?? 'User'}.` : (r.error ?? 'QuickConnect not approved yet.')));
  }
};

/** Creates a lazy renderer mounting `<sbc-server-switcher>` inside `host` (reusing controller & listeners per host). */
export const createLazyServerSwitcher = (deps: LazyServerSwitcherDeps) => {
  const hosts = new WeakMap<HTMLElement, HostSwitcherEntry>();
  const pending = new WeakSet<HTMLElement>();
  const loadMod = deps.loadControllerModule ?? (() => import('../../features/servers/index.ts'));

  return (host: HTMLElement): void => {
    const existing = hosts.get(host);
    if (existing) {
      syncSwitcher(existing, deps.onSummaryChange);
      return;
    }
    if (pending.has(host)) return;
    pending.add(host);

    void loadMod().then(({ createServerSwitchController }) => {
      pending.delete(host);
      const ctrl = createServerSwitchController({
        ...(typeof window !== 'undefined' ? { pageOrigin: window.location.origin, eventTarget: window } : { eventTarget: null }),
        onNotify: (message) => deps.store.dispatch('NOTIFICATION/PUSH', { message }),
        onFlavorSwitch: (flavor) => deps.applyBackendFlavor(flavor, true),
        onStateChange: deps.renderState,
      });

      const entry: HostSwitcherEntry = {
        ctrl,
        busy: false,
        feedback: '',
        el: ensureSharedChildEl<SbcServerSwitcher>(host, 'sbc-server-switcher', 'sbc-server-switcher', (el) => {
          const refresh = () => syncSwitcher(entry, deps.onSummaryChange);
          el.addEventListener('sbc-server-action', (ev: Event) => handleAction(entry, ev, refresh));
          el.addEventListener('sbc-server-auth', (ev: Event) => handleAuth(entry, ev, refresh));
        }),
      };

      hosts.set(host, entry);
      syncSwitcher(entry, deps.onSummaryChange);
    });
  };
};
