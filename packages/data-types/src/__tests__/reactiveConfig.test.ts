import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { BackendCapabilities } from '../backend.ts';
import type { OpenClientEnvConfig, ResolvedClientEnvConfig } from '../env/index.ts';
import type {
  BackendEnvironmentLevel,
  ClientStateLike,
  EnvBackendRouteResult,
  ReactiveRuntimeConfigSlice,
  RuntimeConfigSnapshotLike,
  RuntimeConfigStateHolder,
  RuntimeConfigTransitionReason,
  RuntimeConfigUpdatedDetail,
  ServerConnectionProfile,
  TransportMode,
} from '../reactiveConfig.ts';

const CAPS: BackendCapabilities = {
  emailPasswordAuth: true, devicePinAuth: false, qrPairing: false, quickConnect: false,
  multiProfile: true, multiLibrary: true, directPlayTranscode: true, liveTvEpg: false,
  dvrTimers: false, syncPlay: false, remoteCast: false, offlineDownloads: false,
  audioQueue: false, collections: true, playlists: true, concurrentStreamLease: false,
  adBreaks: false, markPlayed: true, reviewsAndRatings: false, serverAdmin: false,
};

describe('data-types/reactiveConfig', () => {
  it('models reactive runtime config slices, transport mode, and ClientStateLike root schema', () => {
    const envLevel: BackendEnvironmentLevel = 'local';
    const transport: TransportMode = 'gateway';
    const reason: RuntimeConfigTransitionReason = 'server-switched';

    const profile: ServerConnectionProfile = {
      id: 'srv-local',
      name: 'Local Server',
      providerKind: 'jellyfin',
      serverUrl: 'http://127.0.0.1:8096',
      viaMiddleware: true,
      middlewareUrl: 'http://127.0.0.1:8787',
      env: envLevel,
    };

    const route: EnvBackendRouteResult = {
      env: envLevel,
      canonicalBackendEnv: 'dev',
      providerKind: 'jellyfin',
      targetUrl: 'http://127.0.0.1:8787',
      serverUrl: profile.serverUrl,
      viaMiddleware: true,
      middlewareUrl: 'http://127.0.0.1:8787',
      profileId: profile.id,
      source: 'profile',
    };

    const envCfg: OpenClientEnvConfig = {
      env: 'dev',
      label: 'Dev',
      providers: {
        jellyfin: { serverUrl: profile.serverUrl, clientName: 'OpenClient', deviceName: 'Web', version: '0.1.0', capabilities: CAPS },
        ott: { baseUrl: 'https://example.invalid/ott', clientId: 'web', capabilities: CAPS },
        platform: { securityPlaneBaseUrl: 'https://example.invalid/sec', opsSignalsEndpointUrl: null, jwksUrl: 'https://example.invalid/jwks', metricsSampleRate: 0 },
      },
      deployments: {
        workbench: { canonicalOrigin: 'https://example.invalid/wb', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
        'media-composer': { canonicalOrigin: 'https://example.invalid/mc', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
        'platform-demos': { canonicalOrigin: 'https://example.invalid/pd', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
        portfolio: { canonicalOrigin: 'https://example.invalid/pf', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
      },
      servers: [],
      defaults: { defaultBackendFlavor: 'jellyfin', notificationAutoDismissMs: 3000, playheadUpdateIntervalMs: 5000, remoteConfigEnabled: false },
    };

    const resolved: ResolvedClientEnvConfig = {
      schemaVersion: '1.0.0',
      config: envCfg,
      currentClientEnv: 'local',
      currentBackendEnv: 'dev',
      source: 'override',
    };

    const slice: ReactiveRuntimeConfigSlice = {
      resolved,
      route,
      signals: { href: 'http://127.0.0.1:4173' },
      activeProfile: profile,
      deviceTargetId: 'desktop-web',
      revision: 2,
      lastReason: reason,
      updatedAt: '2026-01-01T00:00:00Z',
    };

    const snap: RuntimeConfigSnapshotLike = slice;
    const holder: RuntimeConfigStateHolder = { runtimeConfig: slice };
    const detail: RuntimeConfigUpdatedDetail = { previous: null, current: slice, reason };
    const state: ClientStateLike = {
      route: { path: '/', params: {}, query: {} },
      session: { authenticated: false, userId: null, accountPlan: 'free', expired: false },
      profiles: { items: [], activeProfileId: null },
      catalog: { hero: null, rails: [], selectedItem: null, searchResults: [], query: '' },
      watchlist: [],
      watchHistory: [],
      playhead: { itemId: null, positionSec: 0, durationSec: 0, state: 'idle' },
      upNext: { item: null, countdownSec: 0, visible: false },
      settings: {
        appLanguage: 'en',
        audioLanguage: 'en',
        subtitleLanguage: 'off',
        closedCaptions: false,
        matureContentEnabled: false,
        autoplayNext: true,
        textDirection: 'ltr',
      },
      notifications: [],
      activePanel: null,
      activeError: null,
      featureFlags: {},
      runtimeConfig: snap,
    };

    assert.equal(transport, 'gateway');
    assert.equal(holder.runtimeConfig?.revision, 2);
    assert.equal(detail.reason, 'server-switched');
    assert.equal(state.runtimeConfig?.deviceTargetId, 'desktop-web');
  });
});
