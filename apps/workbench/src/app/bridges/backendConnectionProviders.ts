import { isHttpUrl } from '@openwebclient/data-types';
import { SERVER_PROVIDER_FLAVORS } from '@openwebclient/backend-contract';
import {
  BACKEND_CONNECTION_PROVIDER,
  BACKEND_DI_LAYER,
  JELLYFIN_AUTH_METHOD,
  type BackendConnectionProviderSpec,
  type BackendDiLayer,
} from '@openwebclient/ui-account';
import type { ServerSwitchController } from '../../features/servers/index.ts';
import type { WorkbenchBackendSnapshot } from '../../shared/index.ts';

/** Resolves the default DI layer for the active workbench backend snapshot. */
export const resolveDefaultBackendDiLayer = (backend: WorkbenchBackendSnapshot | null): BackendDiLayer => {
  if (backend?.flavor === SERVER_PROVIDER_FLAVORS.OTT) return BACKEND_DI_LAYER.HTTPS_OTT;
  if (backend?.flavor === SERVER_PROVIDER_FLAVORS.JELLYFIN) return BACKEND_DI_LAYER.SELF_HOSTED;
  return BACKEND_DI_LAYER.LOCAL_MOCK;
};

/** Builds DI provider specs for `createBackendConnectionFlowPlugin` in Workbench. */
export const buildBackendConnectionProviders = (
  ctrl: ServerSwitchController,
  defaultUrl: string | undefined,
): ReadonlyArray<BackendConnectionProviderSpec> => [
  {
    id: BACKEND_CONNECTION_PROVIDER.JELLYFIN,
    label: 'Jellyfin Local / HTTPS',
    layer: BACKEND_DI_LAYER.SELF_HOSTED,
    ...(defaultUrl ? { defaultUrl } : {}),
    requiresEndpoint: true,
    requiresAuth: true,
    authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD, JELLYFIN_AUTH_METHOD.QUICK_CONNECT],
    probe: async (serverUrl) => {
      const saved = await ctrl.saveCustomServer({ targetUrl: serverUrl, name: serverUrl, flavor: SERVER_PROVIDER_FLAVORS.JELLYFIN });
      if (!saved.ok) return { ok: false, error: saved.error || 'Unable to save Jellyfin server URL.' };

      const probed = await ctrl.probeActiveGateway();
      if (!probed.ok) return { ok: false, error: probed.message || 'Unable to reach Jellyfin server.' };
      return { ok: true, serverName: ctrl.getActiveProfile()?.name || serverUrl, authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD, JELLYFIN_AUTH_METHOD.QUICK_CONNECT] };
    },
    authenticate: async ({ serverUrl, authMethod, username, password }) => {
      if (authMethod === JELLYFIN_AUTH_METHOD.QUICK_CONNECT) {
        const qc = await ctrl.startQuickConnect({ serverUrl });
        return { ok: false, error: `Approve Quick Connect code ${qc.code ?? 'pending'} on a signed-in client, or use Password.` };
      }

      const auth = await ctrl.signInWithPassword({ serverUrl, username, password });
      const profile = ctrl.getActiveProfile();
      if (!auth.ok || !auth.user?.id?.trim() || !auth.accessToken?.trim() || !profile) return { ok: false, error: auth.error || 'Invalid credentials or server session.' };
      return { ok: true, session: { serverUrl: profile.targetUrl, serverName: profile.name, user: { id: auth.user.id, name: auth.user.name || username }, accessToken: auth.accessToken } };
    },
  },
  {
    id: BACKEND_CONNECTION_PROVIDER.OPENCLIENT_OTT,
    label: 'OpenClient OTT JSON',
    layer: BACKEND_DI_LAYER.HTTPS_OTT,
    requiresEndpoint: true,
    requiresAuth: false,
    probe: (url) => (isHttpUrl(url) ? { ok: true, serverName: 'OpenClient OTT Catalog' } : { ok: false, error: 'Enter a valid http:// or https:// OTT catalog URL.' }),
  },
  {
    id: BACKEND_CONNECTION_PROVIDER.LOCAL_MOCK,
    label: 'Local Mock Sandbox',
    layer: BACKEND_DI_LAYER.LOCAL_MOCK,
    requiresEndpoint: false,
    requiresAuth: false,
  },
];
