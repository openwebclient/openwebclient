import type { ClientState, ReactiveStore } from '@openwebclient/core';

/** Dependencies for lazy-loading the Workbench server-switcher card. */
export interface LazyServerSwitcherDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly applyBackendFlavor: (flavor: string, persist?: boolean) => Promise<void>;
  readonly onSummaryChange: (summary: string) => void;
  readonly renderState: () => void;
}

/** Creates a lazy renderer for the Workbench server switcher card. */
export const createLazyServerSwitcher = (deps: LazyServerSwitcherDeps) => (host: HTMLElement): void => {
  void import('../../features/servers/index.ts').then(({ createServerSwitchController, renderServerSwitcherCard }) => {
    const ctrl = createServerSwitchController({
      pageOrigin: window.location.origin,
      eventTarget: window,
      onNotify: (message) => deps.store.dispatch('NOTIFICATION/PUSH', { message }),
      onFlavorSwitch: (flavor) => deps.applyBackendFlavor(flavor, true),
      onStateChange: deps.renderState,
    });

    deps.onSummaryChange(ctrl.getSummary());
    renderServerSwitcherCard(host, ctrl);
  });
};
