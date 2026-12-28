import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { BackendCapabilities } from '../backend.ts';
import type {
  BackendEnvId,
  CanonicalBackendEnvId,
  CanonicalClientEnvId,
  ChooseClientEnvConfigOptions,
  ClientEnvConfigErrorCode,
  ClientEnvId,
  ClientEnvToBackendEnvMap,
  OpenClientEnvConfig,
  OpenClientRootEnvConfig,
  OpenClientRuntimeConfig,
  ResolveRuntimeBootConfigInput,
  ResolvedClientEnvConfig,
  ResolvedRuntimeBootConfig,
  RuntimeEnvSignals,
  SavedServerProfile,
  SignedRuntimeConfigOverlay,
  UrlToClientEnvEntry,
  UrlToClientEnvMap,
} from '../env/index.ts';

const CAPS: BackendCapabilities = {
  emailPasswordAuth: true, devicePinAuth: false, qrPairing: false, quickConnect: false,
  multiProfile: true, multiLibrary: true, directPlayTranscode: true, liveTvEpg: false,
  dvrTimers: false, syncPlay: false, remoteCast: false, offlineDownloads: false,
  audioQueue: false, collections: true, playlists: true, concurrentStreamLease: false,
  adBreaks: false, markPlayed: true, reviewsAndRatings: false, serverAdmin: false,
};

describe('data-types/env', () => {
  it('models canonical environment maps, OpenClientEnvConfig, and resolution envelopes', () => {
    const backendEnv: CanonicalBackendEnvId = 'prod';
    const customBackendEnv: BackendEnvId = 'canary';
    const clientEnv: CanonicalClientEnvId = 'workbench_prod';
    const customClientEnv: ClientEnvId = 'partner_tv';
    const errCode: ClientEnvConfigErrorCode = 'INVALID_OVERLAY_SIGNATURE';

    const rule: UrlToClientEnvEntry = { urlRegex: /^https:\/\/example\.invalid/, clientEnv };
    const urlMap: UrlToClientEnvMap = [rule];
    const envMap: ClientEnvToBackendEnvMap = { [clientEnv]: backendEnv, [customClientEnv]: customBackendEnv };
    const savedServer: SavedServerProfile = {
      id: 'srv-1',
      name: 'Loopback',
      url: 'http://127.0.0.1:8096',
      flavor: 'jellyfin',
      env: 'local',
    };

    const envCfg: OpenClientEnvConfig = {
      env: backendEnv,
      label: 'Production',
      providers: {
        jellyfin: { serverUrl: 'https://example.invalid/jf', clientName: 'OpenClient', deviceName: 'Web', version: '0.1.0', capabilities: CAPS },
        ott: { baseUrl: 'https://example.invalid/ott', clientId: 'web', capabilities: CAPS },
        platform: { securityPlaneBaseUrl: 'https://example.invalid/sec', opsSignalsEndpointUrl: null, jwksUrl: 'https://example.invalid/.well-known/jwks.json', metricsSampleRate: 0.1 },
      },
      deployments: {
        workbench: { canonicalOrigin: 'https://example.invalid/wb', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
        'media-composer': { canonicalOrigin: 'https://example.invalid/mc', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
        'platform-demos': { canonicalOrigin: 'https://example.invalid/pd', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
        portfolio: { canonicalOrigin: 'https://example.invalid/pf', themeStorageKey: 't', manifestPath: '/m.json', opsSignalsEndpointUrl: null },
      },
      servers: [savedServer],
      defaults: { defaultBackendFlavor: 'jellyfin', notificationAutoDismissMs: 4000, playheadUpdateIntervalMs: 5000, remoteConfigEnabled: true },
    };

    const root: OpenClientRootEnvConfig = { [backendEnv]: envCfg };
    const signals: RuntimeEnvSignals = { href: 'https://example.invalid/wb', clientEnvOverride: null };
    const options: ChooseClientEnvConfigOptions = { urlToClientEnvMap: urlMap, clientEnvToBackendEnvMap: envMap, rootConfig: root, signals, failClosed: true };
    const resolved: ResolvedClientEnvConfig = { schemaVersion: '1.0.0', config: envCfg, currentClientEnv: clientEnv, currentBackendEnv: backendEnv, source: 'url-rule' };
    const runtimeCfg: OpenClientRuntimeConfig = { backendMode: 'jellyfin', serverUrl: 'http://127.0.0.1:8096', uiMode: 'web' };
    const bootInput: ResolveRuntimeBootConfigInput = { search: '?mode=ott', origin: 'https://example.invalid', injectedConfig: runtimeCfg, defaultMode: 'jellyfin' };
    const bootResolved: ResolvedRuntimeBootConfig = { mode: 'ott', serverUrl: 'http://127.0.0.1:8096', uiMode: 'web' };
    const overlay: SignedRuntimeConfigOverlay = { schemaVersion: '1.0.0', algorithm: 'HMAC-SHA256', env: backendEnv, issuedAt: '2026-01-01T00:00:00Z', payload: { feature: true }, signature: 'sig-placeholder' };

    assert.equal(errCode, 'INVALID_OVERLAY_SIGNATURE');
    assert.equal(options.failClosed, true);
    assert.equal(resolved.schemaVersion, '1.0.0');
    assert.equal(bootInput.defaultMode, 'jellyfin');
    assert.equal(bootResolved.uiMode, 'web');
    assert.equal(overlay.algorithm, 'HMAC-SHA256');
  });
});
