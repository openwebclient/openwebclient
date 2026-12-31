import { STORE_ACTIONS } from '@openwebclient/core';
import {
  handleServerActionEvent,
  handleServerAuthEvent,
  probeActiveServerEntry,
  type AuthenticatedServerPayload,
  type ConnectionStepPhase,
  type SwitcherHostState,
} from '@openwebclient/app-kit/servers';
import { ensureSharedChildEl } from '@openwebclient/app-kit/views/dom';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { SbcServerSwitcher } from '@openwebclient/ui-account';
import type { ServerSwitchController, ServerSwitchControllerDeps } from '../../features/servers/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Dependencies for lazy-loading the Workbench `<sbc-server-switcher>` element. */
export interface LazyServerSwitcherDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly applyBackendFlavor: (flavor: string, persist?: boolean) => Promise<void>;
  readonly onSummaryChange: (summary: string) => void;
  readonly onAuthenticated?: (payload: AuthenticatedServerPayload) => Promise<void> | void;
  readonly renderState: () => void;
  readonly loadControllerModule?: () => Promise<{ createServerSwitchController: (deps?: ServerSwitchControllerDeps) => ServerSwitchController }>;
}

interface HostSwitcherEntry extends SwitcherHostState {
  readonly ctrl: ServerSwitchController;
  readonly el: SbcServerSwitcher;
}

const resolvePhase = (e: HostSwitcherEntry): ConnectionStepPhase =>
  e.probing
    ? 'probing'
    : e.busy
      ? 'authenticating'
      : e.ctrl.getAuthState().authenticated
        ? 'authenticated'
        : e.phase === 'connected' && e.ctrl.getActiveProfile()
          ? 'connected'
          : 'disconnected';

const syncSwitcher = (entry: HostSwitcherEntry, onSummaryChange: (s: string) => void): void => {
  const { ctrl, el } = entry;
  const active = ctrl.getActiveProfile();
  const neg = ctrl.getNegotiation();
  const auth = ctrl.getAuthState();

  el.servers = ctrl.listProfiles().map((p) => ({
    id: p.id, name: p.name, url: p.gatewayUrl ? `${p.targetUrl} via ${p.gatewayUrl}` : p.targetUrl, targetUrl: p.targetUrl, flavor: p.flavor,
  }));
  el.activeServerId = active?.id ?? null;
  el.quickConnectState = auth.quickConnect;

  el.authBusy = entry.busy;
  el.probeBusy = entry.probing;
  el.connectionState = { phase: resolvePhase(entry), serverName: active?.name ?? null, serverUrl: active?.targetUrl ?? null, username: auth.user?.name ?? null };
  el.errorBanner = entry.errorBanner;
  el.statusMessage = entry.feedback || (neg ? `${neg.mode} mode · ${neg.reason}` : '');
  onSummaryChange(ctrl.getSummary());
};

/** Creates a lazy renderer mounting `<sbc-server-switcher>` inside `host` (reusing controller & listeners per host). */
export const createLazyServerSwitcher = (deps: LazyServerSwitcherDeps) => {
  const hosts = new WeakMap<HTMLElement, HostSwitcherEntry>();
  const pending = new WeakSet<HTMLElement>();
  const loadMod = deps.loadControllerModule ?? (() => import('../../features/servers/index.ts'));

  return (host: HTMLElement): void => {
    const existing = hosts.get(host);
    if (existing) { syncSwitcher(existing, deps.onSummaryChange); return; }
    if (pending.has(host)) return;
    pending.add(host);

    void loadMod().then(({ createServerSwitchController }) => {
      pending.delete(host);
      const ctrl = createServerSwitchController({
        ...(typeof window !== 'undefined' ? { pageOrigin: window.location.origin, eventTarget: window } : { eventTarget: null }),
        onNotify: (message) => deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message }),
        onFlavorSwitch: (flavor) => deps.applyBackendFlavor(flavor, true),
        onStateChange: deps.renderState,
      });

      const entry: HostSwitcherEntry = {
        ctrl, busy: false, probing: false, feedback: '', errorBanner: null,
        phase: ctrl.getAuthState().authenticated ? 'authenticated' : 'disconnected',
        ...(deps.onAuthenticated ? { onAuthenticated: deps.onAuthenticated } : {}),
        el: ensureSharedChildEl<SbcServerSwitcher>(host, SBC_TAGS.SERVER_SWITCHER, SBC_TAGS.SERVER_SWITCHER, (el) => {
          const refresh = () => syncSwitcher(entry, deps.onSummaryChange);
          el.addEventListener('sbc-server-action', (ev: Event) => handleServerActionEvent(entry, ev, refresh));
          el.addEventListener('sbc-server-auth', (ev: Event) => handleServerAuthEvent(entry, ev, refresh));
          el.addEventListener('sbc-server-error-dismiss', () => { entry.errorBanner = null; refresh(); });
          el.addEventListener('sbc-server-error-retry', () => { void probeActiveServerEntry(entry, refresh); });
        }),
      };

      hosts.set(host, entry);
      syncSwitcher(entry, deps.onSummaryChange);
    });
  };
};
