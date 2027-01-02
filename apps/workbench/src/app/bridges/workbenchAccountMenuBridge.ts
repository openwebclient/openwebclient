import { APP_PATHS } from '@openwebclient/app-kit/routing';
import { SERVER_PROVIDER_FLAVORS } from '@openwebclient/backend-contract';
import { ACCOUNT_ACTION_KIND, ACCOUNT_SESSION_KIND, type AccountMenuContract } from '@openwebclient/data-types/account';
import { STORE_ACTIONS, type ClientRouter, type ClientState, type ReactiveStore } from '@openwebclient/core';
import { ACCOUNT_MENU_EVENT, BACKEND_DI_LAYER, type SbcAccountMenu, type SbcStepFlowModal } from '@openwebclient/ui-account';
import { getEventDetailRecord, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';
import { ensureComponentsForTags } from '#src/components/lazyRegistry.js';
import type { WorkbenchBackendSnapshot } from '../../shared/index.ts';
import { buildBackendConnectionProviders, resolveDefaultBackendDiLayer } from './backendConnectionProviders.ts';
import { getSavedServerUrl } from './workbenchSessionRestore.ts';

/** Dependencies for the lazy Workbench `<sbc-account-menu>` and `<sbc-step-flow-modal>` bridge. */
export interface WorkbenchAccountMenuBridgeDeps {
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly getActiveBackend: () => WorkbenchBackendSnapshot | null;
  readonly getServerSummary: () => string;
  readonly isAuthenticated?: () => boolean;
  readonly applyBackendFlavor?: (flavor: string, announce?: boolean) => Promise<void>;
  readonly onSignOut?: () => Promise<void> | void;
  readonly onAuthenticated: (payload: {
    readonly serverUrl: string;
    readonly serverName: string;
    readonly user: { readonly id: string; readonly name: string };
    readonly accessToken: string;
  }) => Promise<void>;
}

/** Controller returned by `createWorkbenchAccountMenuController`. */
export interface WorkbenchAccountMenuController {
  readonly toggleAccountMenu: () => Promise<void>;
  readonly openConnectionFlow: () => Promise<void>;
}

/** Builds a session-aware `AccountMenuContract` from the active backend and auth state. */
export const buildAccountMenuContract = (deps: WorkbenchAccountMenuBridgeDeps): AccountMenuContract => {
  const backend = deps.getActiveBackend();
  const authed = deps.isAuthenticated
    ? deps.isAuthenticated()
    : backend?.backendId === SERVER_PROVIDER_FLAVORS.JELLYFIN || backend?.backendId === 'jellyfin-live';

  if (!authed) {
    return {
      sessionKind: ACCOUNT_SESSION_KIND.ANONYMOUS,
      identity: { displayName: 'Guest', subtitle: `Disconnected · ${backend?.label ?? deps.getServerSummary()}`, initials: 'G' },
      primaryAction: { kind: ACCOUNT_ACTION_KIND.NAVIGATE, label: 'Open Settings', targetPath: APP_PATHS.settings() },
      links: [],
    };
  }

  const profiles = (backend?.profiles ?? []).map((p, idx) => ({ id: p.id || `p-${idx}`, name: p.name || `Profile ${idx + 1}`, active: idx === 0 }));
  const displayName = profiles[0]?.name ?? 'Signed-In User';

  return {
    sessionKind: ACCOUNT_SESSION_KIND.AUTHENTICATED,
    identity: { displayName, subtitle: `${backend?.label ?? deps.getServerSummary()} · ${backend?.capabilitiesSummary ?? 'Connected'}`, initials: displayName.slice(0, 2) },
    ...(profiles.length > 0 ? { profiles } : {}),
    primaryAction: { kind: ACCOUNT_ACTION_KIND.MANAGE_CONNECTION, label: 'Switch Backend / Server' },
    links: [{ label: 'Profiles', path: APP_PATHS.profiles() }, { label: 'Settings', path: APP_PATHS.settings() }, { label: 'Sign Out', path: '#sign-out' }],
  };
};

/** Creates a lazy controller for `<sbc-account-menu>` and the unified `<sbc-step-flow-modal>` connection flow. */
export const createWorkbenchAccountMenuController = (deps: WorkbenchAccountMenuBridgeDeps): WorkbenchAccountMenuController => {
  let menuEl: SbcAccountMenu | null = null;
  let modalEl: SbcStepFlowModal | null = null;

  const openConnectionFlow = async (): Promise<void> => {
    await ensureComponentsForTags([SBC_TAGS.ACCOUNT_MENU, SBC_TAGS.STEP_FLOW_MODAL]);
    const [{ SbcStepFlowModal: StepModalCtor, createBackendConnectionFlowPlugin }, { createServerSwitchController }] = await Promise.all([
      import('@openwebclient/ui-account'),
      import('../../features/servers/index.ts'),
    ]);

    if (!modalEl) {
      const created = document.createElement(SBC_TAGS.STEP_FLOW_MODAL);
      if (!(created instanceof StepModalCtor)) return;
      modalEl = created;
      document.body.appendChild(modalEl);
    }

    const ctrl = createServerSwitchController({
      ...(typeof window !== 'undefined' ? { pageOrigin: window.location.origin, eventTarget: window } : { eventTarget: null }),
      onNotify: (message) => deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message }),
    });
    const active = ctrl.getActiveProfile();
    const defaultUrl = getSavedServerUrl() || active?.targetUrl;

    modalEl.openFlow(createBackendConnectionFlowPlugin({
      defaultLayer: resolveDefaultBackendDiLayer(deps.getActiveBackend()),
      ...(defaultUrl ? { defaultServerUrl: defaultUrl } : {}),
      providers: buildBackendConnectionProviders(ctrl, defaultUrl),
      onComplete: async (result) => {
        if (result.session) { await deps.onAuthenticated(result.session); return; }
        if (result.layer === BACKEND_DI_LAYER.HTTPS_OTT) { await deps.applyBackendFlavor?.(SERVER_PROVIDER_FLAVORS.OTT, true); return; }
        if (result.layer === BACKEND_DI_LAYER.LOCAL_MOCK) await deps.onSignOut?.();
      },
    }));
  };

  const toggleAccountMenu = async (): Promise<void> => {
    await ensureComponentsForTags([SBC_TAGS.ACCOUNT_MENU, SBC_TAGS.STEP_FLOW_MODAL]);
    if (!menuEl) {
      const { SbcAccountMenu: AccountMenuCtor } = await import('@openwebclient/ui-account');
      const created = document.createElement(SBC_TAGS.ACCOUNT_MENU);
      if (!(created instanceof AccountMenuCtor)) return;
      menuEl = created;

      menuEl.addEventListener(ACCOUNT_MENU_EVENT.ACTION, (ev: Event) => {
        const detail = getEventDetailRecord(ev);
        const kind = readRecordString(detail, 'kind');
        const targetPath = readRecordString(detail, 'targetPath');

        if (kind === ACCOUNT_ACTION_KIND.SIGN_OUT || targetPath === '#sign-out') void deps.onSignOut?.();
        else if (kind === ACCOUNT_ACTION_KIND.SIGN_IN || kind === ACCOUNT_ACTION_KIND.MANAGE_CONNECTION) void openConnectionFlow();
        else if (kind === ACCOUNT_ACTION_KIND.NAVIGATE && targetPath) deps.router.navigate(targetPath);
        else if (kind === ACCOUNT_ACTION_KIND.SWITCH_PROFILE) deps.router.navigate(APP_PATHS.profiles());
      });
      document.body.appendChild(menuEl);
    }

    menuEl.contract = buildAccountMenuContract(deps);
    menuEl.open = !menuEl.open;
  };

  return { toggleAccountMenu, openConnectionFlow };
};

/** Backwards-compatible toggle factory for `<sbc-account-menu>` in Workbench. */
export const createWorkbenchAccountMenuBridge = (deps: WorkbenchAccountMenuBridgeDeps): (() => Promise<void>) =>
  createWorkbenchAccountMenuController(deps).toggleAccountMenu;
