import { ensureSharedChildEl } from '@openwebclient/app-kit/views/dom';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { SbcServerSwitcher } from '@openwebclient/ui-account';

/** Dependencies for lazy-loading the Workbench `<sbc-server-switcher>` element. */
export interface LazyServerSwitcherDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly applyBackendFlavor: (flavor: string, persist?: boolean) => Promise<void>;
  readonly onSummaryChange: (summary: string) => void;
  readonly renderState: () => void;
}

/** Creates a lazy renderer mounting `<sbc-server-switcher>` inside `host` (e.g. `<sbc-settings-router>`'s `servers` slot). */
export const createLazyServerSwitcher = (deps: LazyServerSwitcherDeps) => (host: HTMLElement): void => {
  void import('../../features/servers/index.ts').then(({ createServerSwitchController }) => {
    const ctrl = createServerSwitchController({
      pageOrigin: window.location.origin,
      eventTarget: window,
      onNotify: (message) => deps.store.dispatch('NOTIFICATION/PUSH', { message }),
      onFlavorSwitch: (flavor) => deps.applyBackendFlavor(flavor, true),
      onStateChange: deps.renderState,
    });

    const syncSwitcher = (el: SbcServerSwitcher): void => {
      const profiles = ctrl.listProfiles();
      const active = ctrl.getActiveProfile();
      const neg = ctrl.getNegotiation();

      el.servers = profiles.map((p) => ({
        id: p.id,
        name: p.name,
        url: p.gatewayUrl ? `${p.targetUrl} via ${p.gatewayUrl}` : p.targetUrl,
        flavor: p.flavor,
      }));
      el.activeServerId = active?.id ?? null;
      el.statusMessage = neg ? `${neg.mode} mode · ${neg.reason}` : '';
      deps.onSummaryChange(ctrl.getSummary());
    };

    const switcherEl = ensureSharedChildEl<SbcServerSwitcher>(
      host,
      'sbc-server-switcher',
      'sbc-server-switcher',
      (el) => {
        el.addEventListener('sbc-server-action', (ev: Event) => {
          const detail: { readonly action?: string; readonly serverId?: string; readonly url?: string } =
            Reflect.get(ev, 'detail') ?? {};
          if (detail.action === 'connect' && detail.serverId) {
            void ctrl.selectServer(detail.serverId).then(() => syncSwitcher(el));
          } else if (detail.action === 'remove' && detail.serverId) {
            ctrl.removeServer(detail.serverId);
            syncSwitcher(el);
          } else if (detail.action === 'add' && detail.url) {
            ctrl.saveCustomServer({ name: detail.url, targetUrl: detail.url, flavor: 'jellyfin' });
            syncSwitcher(el);
          } else if (detail.action === 'demo-mode') {
            void ctrl.selectServer('demo-jellyfin').then(() => syncSwitcher(el));
          }
        });
      },
    );
    syncSwitcher(switcherEl);
  });
};
