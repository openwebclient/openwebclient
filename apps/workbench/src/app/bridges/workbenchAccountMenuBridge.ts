import { ACCOUNT_ACTION_KIND, ACCOUNT_SESSION_KIND, type AccountMenuContract } from '@openwebclient/data-types/account';
import { STORE_ACTIONS, type ClientRouter, type ClientState, type ReactiveStore } from '@openwebclient/core';
import type { SbcAccountMenu, SbcStepFlowModal } from '@openwebclient/ui-account';
import { getEventDetailRecord, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import { ensureComponentsForTags } from '#src/components/lazyRegistry.js';
import type { WorkbenchBackendSnapshot } from '../../shared/index.ts';

/** Dependencies for the lazy Workbench `<sbc-account-menu>` and `<sbc-step-flow-modal>` bridge. */
export interface WorkbenchAccountMenuBridgeDeps {
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly getActiveBackend: () => WorkbenchBackendSnapshot | null;
  readonly getServerSummary: () => string;
  readonly onAuthenticated: (payload: {
    readonly serverUrl: string;
    readonly serverName: string;
    readonly user: { readonly id: string; readonly name: string };
    readonly accessToken: string;
  }) => Promise<void>;
}

const buildAccountMenuContract = (deps: WorkbenchAccountMenuBridgeDeps): AccountMenuContract => {
  const backend = deps.getActiveBackend();
  const isJellyfin = backend?.backendId === 'jellyfin';
  const profiles = (backend?.profiles ?? []).map((p, idx) => ({ id: p.id || `p-${idx}`, name: p.name || `Profile ${idx + 1}`, active: idx === 0 }));
  const displayName = profiles[0]?.name ?? 'Household Profile';

  return {
    sessionKind: isJellyfin ? ACCOUNT_SESSION_KIND.AUTHENTICATED : ACCOUNT_SESSION_KIND.ANONYMOUS,
    identity: { displayName, subtitle: backend?.label ?? deps.getServerSummary(), initials: displayName.slice(0, 2) },
    ...(profiles.length > 0 ? { profiles } : {}),
    primaryAction: isJellyfin ? { kind: ACCOUNT_ACTION_KIND.MANAGE_CONNECTION, label: 'Switch Server' } : { kind: ACCOUNT_ACTION_KIND.SIGN_IN, label: 'Connect Jellyfin Server' },
    links: [{ label: 'Profiles', path: '/profiles' }, { label: 'Server Connection', path: '/servers' }, { label: 'Settings', path: '/settings' }],
  };
};

/** Creates a lazy toggle controller for `<sbc-account-menu>` and `<sbc-step-flow-modal>` in Workbench. */
export const createWorkbenchAccountMenuBridge = (deps: WorkbenchAccountMenuBridgeDeps): (() => Promise<void>) => {
  let menuEl: SbcAccountMenu | null = null;
  let modalEl: SbcStepFlowModal | null = null;

  const openAuthFlowModal = async (): Promise<void> => {
    await ensureComponentsForTags(['sbc-account-menu', 'sbc-step-flow-modal']);
    const [{ SbcStepFlowModal: StepModalCtor, createJellyfinAuthFlowPlugin }, { createServerSwitchController }] = await Promise.all([
      import('@openwebclient/ui-account'),
      import('../../features/servers/index.ts'),
    ]);

    if (!modalEl) {
      const created = document.createElement('sbc-step-flow-modal');
      if (!(created instanceof StepModalCtor)) return;
      modalEl = created;
      document.body.appendChild(modalEl);
    }

    const ctrl = createServerSwitchController({
      ...(typeof window !== 'undefined' ? { pageOrigin: window.location.origin, eventTarget: window } : { eventTarget: null }),
      onNotify: (message) => deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message }),
    });
    const active = ctrl.getActiveProfile();

    modalEl.openFlow(createJellyfinAuthFlowPlugin({
      ...(active?.targetUrl ? { defaultServerUrl: active.targetUrl } : {}),
      probeServer: async (serverUrl) => {
        try {
          const saved = await ctrl.saveCustomServer({ targetUrl: serverUrl, name: serverUrl, flavor: 'jellyfin' });
          if (!saved.ok) return { ok: false, error: saved.error || 'Unable to save Jellyfin server URL.' };

          const probed = await ctrl.probeActiveGateway();
          if (!probed.ok) return { ok: false, error: probed.message || 'Unable to reach Jellyfin server.' };

          const profile = ctrl.getActiveProfile();
          return { ok: true, serverName: profile?.name || serverUrl, authMethods: ['password', 'quick-connect'] };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Server probe failed.' };
        }
      },
      authenticatePassword: async ({ serverUrl, username, password }) => {
        try {
          const auth = await ctrl.signInWithPassword({ serverUrl, username, password });
          const profile = ctrl.getActiveProfile();
          if (!auth.ok || !auth.user || !auth.accessToken || !profile) {
            return { ok: false, error: auth.error || 'Invalid credentials or server session.' };
          }

          return {
            ok: true,
            session: { serverUrl: profile.targetUrl, serverName: profile.name, user: { id: auth.user.id, name: auth.user.name || username }, accessToken: auth.accessToken },
          };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Authentication failed.' };
        }
      },
      authenticateQuickConnect: async ({ serverUrl }) => {
        try {
          const qc = await ctrl.startQuickConnect({ serverUrl });
          return { ok: false, error: `Approve Quick Connect code ${qc.code ?? 'pending'} on a signed-in client, or use Password.` };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Quick Connect failed.' };
        }
      },
      onAuthenticated: deps.onAuthenticated,
    }));
  };

  return async (): Promise<void> => {
    await ensureComponentsForTags(['sbc-account-menu', 'sbc-step-flow-modal']);
    if (!menuEl) {
      const { SbcAccountMenu: AccountMenuCtor } = await import('@openwebclient/ui-account');
      const created = document.createElement('sbc-account-menu');
      if (!(created instanceof AccountMenuCtor)) return;
      menuEl = created;

      menuEl.addEventListener('sbc-account-action', (ev: Event) => {
        const detail = getEventDetailRecord(ev);
        const kind = readRecordString(detail, 'kind');
        const targetPath = readRecordString(detail, 'targetPath');

        if (kind === ACCOUNT_ACTION_KIND.SIGN_IN || kind === ACCOUNT_ACTION_KIND.MANAGE_CONNECTION) void openAuthFlowModal();
        else if (kind === ACCOUNT_ACTION_KIND.NAVIGATE && targetPath) deps.router.navigate(targetPath);
        else if (kind === ACCOUNT_ACTION_KIND.SWITCH_PROFILE) deps.router.navigate('/profiles');
      });

      document.body.appendChild(menuEl);
    }

    menuEl.contract = buildAccountMenuContract(deps);
    menuEl.open = !menuEl.open;
  };
};
