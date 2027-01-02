import type { L1ExtensionRegistry } from '@openwebclient/backend-contract/l1';
import { assertMediaBackendContract } from '@openwebclient/backend-contract/contract';
import { STREAMING_OTT_CAPABILITIES } from '@openwebclient/backend-contract/providerCapabilities';
import type { OpenClientRootEnvConfig, RuntimeEnvSignals } from '@openwebclient/client-env-config/types';
import { DEPLOYED_DEVICE, type DeviceContext } from '@openwebclient/data-types/device';
import { createJsonHttpClient, isTerminalAuthFailure, type FetchLike } from '@openwebclient/transport/http';
import { createStreamingOttAuthAndProfiles, type StreamingOttState } from './authAndProfiles.ts';
import { createStreamingOttCatalogAndUserData } from './catalogAndUserData.ts';
import {
  OTT_ENV_TIERS,
  isOttEnvTier,
  resolveOttEnvironment,
  type OttEnvTier,
  type ResolveOttEnvironmentOptions,
  type ResolvedOttEnvironment,
} from './envConfig.ts';
import {
  createStreamingOttAdminIngestL1,
  createStreamingOttLiveBroadcastL1,
  createStreamingOttVodLibraryL1,
} from './l1/index.ts';
import { createStreamingOttPlaybackAndEcosystem } from './playbackAndEcosystem.ts';

export {
  OTT_ENV_TIERS,
  isOttEnvTier,
  resolveOttEnvironment,
  type OttEnvTier,
  type ResolveOttEnvironmentOptions,
  type ResolvedOttEnvironment,
};
export {
  createStreamingOttAdminIngestL1,
  createStreamingOttLiveBroadcastL1,
  createStreamingOttVodLibraryL1,
} from './l1/index.ts';

/** Environment, base URL, client ID, session-expiry callback, and transport DI options for `createStreamingOttBackendAdapter`. */
export interface CreateStreamingOttBackendOptions {
  readonly envTier?: OttEnvTier;
  readonly baseUrl?: string;
  readonly clientId?: string;
  readonly securityPlaneBaseUrl?: string;
  readonly jwksUrl?: string;
  readonly envSignals?: RuntimeEnvSignals;
  readonly rootEnvConfig?: OpenClientRootEnvConfig;
  readonly fetchImpl?: FetchLike | null;
  readonly deviceContext?: Pick<DeviceContext, 'targetId' | 'playbackProfile'> | null;
  readonly onSessionExpired?: (() => void) | null;
}

/** Instantiates a contract-validated Streaming OTT backend DI adapter with dynamic `@openwebclient/client-env-config` resolution and L1 extensions. */
export const createStreamingOttBackendAdapter = ({
  envTier,
  baseUrl,
  clientId,
  securityPlaneBaseUrl,
  jwksUrl,
  envSignals,
  rootEnvConfig,
  fetchImpl = typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null,
  deviceContext = null,
  onSessionExpired = null,
}: CreateStreamingOttBackendOptions = {}) => {
  const environment = resolveOttEnvironment({
    ...(envTier !== undefined ? { envTier } : {}),
    ...(baseUrl !== undefined ? { baseUrl } : {}),
    ...(clientId !== undefined ? { clientId } : {}),
    ...(securityPlaneBaseUrl !== undefined ? { securityPlaneBaseUrl } : {}),
    ...(jwksUrl !== undefined ? { jwksUrl } : {}),
    ...(envSignals !== undefined ? { signals: envSignals } : {}),
    ...(rootEnvConfig !== undefined ? { rootConfig: rootEnvConfig } : {}),
  });

  const state: StreamingOttState = {
    accessToken: null,
    refreshToken: null,
    activeProfileId: null,
    currentUser: null,
  };

  const request = createJsonHttpClient({
    origin: environment.baseUrl,
    fetchImpl,
    errorPrefix: 'OTT',
    getHeaders: ({ auth }) => ({
      'x-client-id': environment.clientId,
      'x-env-tier': environment.envTier,
      'x-device-target': deviceContext?.targetId ?? DEPLOYED_DEVICE.DESKTOP_WEB,
      ...(auth && state.accessToken ? { authorization: `Bearer ${state.accessToken}` } : {}),
      ...(state.activeProfileId ? { 'x-profile-id': state.activeProfileId } : {}),
    }),
    onUnauthorized: async () => {
      if (!state.refreshToken) return false;
      try {
        await authAndProfiles.auth.refreshSession();
        return Boolean(state.accessToken);
      } catch (err: unknown) {
        if (isTerminalAuthFailure(err)) {
          state.accessToken = null;
          state.refreshToken = null;
          state.activeProfileId = null;
          state.currentUser = null;
          onSessionExpired?.();
        }
        return false;
      }
    },
  });

  const authAndProfiles = createStreamingOttAuthAndProfiles({ request, state });
  const catalogAndUserData = createStreamingOttCatalogAndUserData({ request });
  const playbackAndEcosystem = createStreamingOttPlaybackAndEcosystem({ request, deviceContext });

  const l1: L1ExtensionRegistry = Object.freeze({
    vodLibrary: createStreamingOttVodLibraryL1({
      request,
      catalog: catalogAndUserData.catalog,
      playback: playbackAndEcosystem.playback,
      userData: catalogAndUserData.userData,
    }),
    liveBroadcast: createStreamingOttLiveBroadcastL1({
      request,
      liveTv: playbackAndEcosystem.liveTv,
    }),
    adminIngest: createStreamingOttAdminIngestL1(request),
  });

  const adapter = {
    id: 'streaming-ott',
    label: 'Streaming OTT / SVOD Backend API',
    capabilities: STREAMING_OTT_CAPABILITIES,
    environment,
    getJwksEndpoint: () => environment.jwksUrl,
    l1,
    ...authAndProfiles,
    ...catalogAndUserData,
    ...playbackAndEcosystem,
  };

  return assertMediaBackendContract(adapter);
};
