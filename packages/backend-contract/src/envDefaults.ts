import {
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
  SERVER_PROVIDER_FLAVORS,
} from '@openwebclient/primitives/env';
import { buildDefaultDeployments } from './envDeployments.ts';
import { JELLYFIN_CAPABILITIES, STREAMING_OTT_CAPABILITIES } from './providerCapabilities.ts';
import type { SavedServerProfile } from './serverRegistry.ts';
import type {
  CanonicalBackendEnvId,
  ClientEnvToBackendEnvMap,
  OpenClientEnvConfig,
  OpenClientRootEnvConfig,
  UrlToClientEnvMap,
} from './types/index.ts';

const IPV4_RE = /^(?:https?:\/\/)?(?!0)(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?::\d+)?(?:\/|$)/;
const PROD_OPS_URL = 'https://dru0yryfj9.execute-api.us-east-1.amazonaws.com/v1/ops/signals';
const PROD_JWKS_URL = 'https://dru0yryfj9.execute-api.us-east-1.amazonaws.com/.well-known/jwks.json';

/** Current schema version stamped into serialized environment configuration artifacts. */
export const CLIENT_ENV_CONFIG_SCHEMA_VERSION = '1.0.0' as const;

/** JSON Schema Draft 2020-12 contract describing validated environment and deployment configuration. */
export const CLIENT_ENV_CONFIG_JSON_SCHEMA = /*#__PURE__*/ Object.freeze({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'OpenClientEnvConfig',
  type: 'object',
  required: ['schemaVersion', 'currentClientEnv', 'currentBackendEnv', 'source', 'config'],
  properties: {
    schemaVersion: { const: CLIENT_ENV_CONFIG_SCHEMA_VERSION },
    currentClientEnv: { type: 'string', minLength: 1 },
    currentBackendEnv: { type: 'string', minLength: 1 },
    source: { enum: ['override', 'url-rule', 'fallback'] },
    config: {
      type: 'object',
      required: ['env', 'label', 'providers', 'deployments', 'servers', 'defaults'],
    },
  },
});

/** Strict allowlist of public, non-secret env keys accepted by `extractAllowlistedEnvSignals`. */
export const DEFAULT_ENV_ALLOWLIST: ReadonlyArray<string> = /*#__PURE__*/ Object.freeze([
  'OPENCLIENT_CLIENT_ENV',
  'OPENCLIENT_BACKEND_ENV',
  'OPENCLIENT_BACKEND_MODE',
  'OPENCLIENT_SERVER_URL',
  'OPENCLIENT_UI_MODE',
  'OPENCLIENT_OPS_SIGNALS_URL',
  'OPENCLIENT_SECURITY_PLANE_URL',
]);

/** Ordered host URL patterns mapped deterministically to finite-state `ClientEnvId` values. */
export const DEFAULT_URL_TO_CLIENT_ENV_MAP: UrlToClientEnvMap = /*#__PURE__*/ Object.freeze([
  { urlRegex: /tv-webos-prd|openwebclient\.org\/webos/, clientEnv: CANONICAL_CLIENT_ENVS.TV_WEBOS_PROD },
  { urlRegex: /tv-tizen-prd|openwebclient\.org\/tizen/, clientEnv: CANONICAL_CLIENT_ENVS.TV_TIZEN_PROD },
  { urlRegex: /workbench-prd|^https?:\/\/openwebclient-workbench\.web\.app(?:\/|$)/, clientEnv: CANONICAL_CLIENT_ENVS.WORKBENCH_PROD },
  { urlRegex: /^https?:\/\/build-once-spa-platform\.web\.app(?:\/|$)/, clientEnv: CANONICAL_CLIENT_ENVS.PLATFORM_PROD },
  { urlRegex: /^https?:\/\/(?:bbcawodu-portfolio\.web\.app|bradleyawodu\.com)(?:\/|$)/, clientEnv: CANONICAL_CLIENT_ENVS.PORTFOLIO_PROD },
  { urlRegex: /^https?:\/\/(?:www\.)?openwebclient\.org\/pre/, clientEnv: CANONICAL_CLIENT_ENVS.PREPROD },
  { urlRegex: /^https?:\/\/(?:www\.)?openwebclient-media\.web\.app\/pre/, clientEnv: CANONICAL_CLIENT_ENVS.PREPROD },
  { urlRegex: /^https?:\/\/(?:www\.)?openwebclient\.org(?:\/|$)/, clientEnv: CANONICAL_CLIENT_ENVS.PROD },
  { urlRegex: /^https?:\/\/openwebclient-media\.web\.app(?:\/|$)/, clientEnv: CANONICAL_CLIENT_ENVS.PROD },
  { urlRegex: /--pr-\d+|(?:^|[-.])sbx(?:[-.]|$)/, clientEnv: CANONICAL_CLIENT_ENVS.SBX },
  { urlRegex: /(?:^|[/.])stage\.|^https?:\/\/pre\.|-stg(?:[.-]|$)/, clientEnv: CANONICAL_CLIENT_ENVS.STG },
  { urlRegex: /-dev(?:[.-]|$)|^https?:\/\/dev\./, clientEnv: CANONICAL_CLIENT_ENVS.DEV },
  { urlRegex: /localhost|127\.0\.0\.1/, clientEnv: CANONICAL_CLIENT_ENVS.LOCAL },
  { urlRegex: IPV4_RE, clientEnv: CANONICAL_CLIENT_ENVS.LOCAL },
]);

/** Default projection from every `ClientEnvId` container state onto a backend environment tier. */
export const DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP: ClientEnvToBackendEnvMap =
  /*#__PURE__*/ Object.freeze({
    [CANONICAL_CLIENT_ENVS.LOCAL]: CANONICAL_BACKEND_ENVS.STG,
    [CANONICAL_CLIENT_ENVS.SBX]: CANONICAL_BACKEND_ENVS.STG,
    [CANONICAL_CLIENT_ENVS.DEV]: CANONICAL_BACKEND_ENVS.DEV,
    [CANONICAL_CLIENT_ENVS.STG]: CANONICAL_BACKEND_ENVS.STG,
    [CANONICAL_CLIENT_ENVS.PREPROD]: CANONICAL_BACKEND_ENVS.PREPROD,
    [CANONICAL_CLIENT_ENVS.PROD]: CANONICAL_BACKEND_ENVS.PROD,
    [CANONICAL_CLIENT_ENVS.TV_WEBOS_PROD]: CANONICAL_BACKEND_ENVS.PROD,
    [CANONICAL_CLIENT_ENVS.TV_TIZEN_PROD]: CANONICAL_BACKEND_ENVS.PROD,
    [CANONICAL_CLIENT_ENVS.WORKBENCH_PROD]: CANONICAL_BACKEND_ENVS.PROD,
    [CANONICAL_CLIENT_ENVS.PLATFORM_PROD]: CANONICAL_BACKEND_ENVS.PROD,
    [CANONICAL_CLIENT_ENVS.PORTFOLIO_PROD]: CANONICAL_BACKEND_ENVS.PROD,
  });

function buildEnvEntry(
  env: CanonicalBackendEnvId, label: string, jellyfinUrl: string, ottUrl: string,
  securityPlaneUrl: string, opsSignalsUrl: string | null, jwksUrl: string, metricsSampleRate: number,
): OpenClientEnvConfig {
  const servers: ReadonlyArray<SavedServerProfile> = Object.freeze([
    Object.freeze({ id: `jellyfin-${env}`, name: `OpenClient Jellyfin (${label})`, url: jellyfinUrl, flavor: SERVER_PROVIDER_FLAVORS.JELLYFIN }),
    Object.freeze({ id: `ott-${env}`, name: `OpenClient OTT (${label})`, url: ottUrl, flavor: SERVER_PROVIDER_FLAVORS.OTT }),
  ]);
  return Object.freeze({
    env, label,
    providers: Object.freeze({
      jellyfin: Object.freeze({ serverUrl: jellyfinUrl, clientName: 'OpenClient Media', deviceName: 'Browser Client', version: '0.1.30', capabilities: JELLYFIN_CAPABILITIES }),
      ott: Object.freeze({ baseUrl: ottUrl, clientId: `openclient-web-${env}`, capabilities: STREAMING_OTT_CAPABILITIES }),
      platform: Object.freeze({ securityPlaneBaseUrl: securityPlaneUrl, opsSignalsEndpointUrl: opsSignalsUrl, jwksUrl, metricsSampleRate }),
    }),
    deployments: buildDefaultDeployments(env, opsSignalsUrl, jwksUrl),
    servers,
    defaults: Object.freeze({ defaultBackendFlavor: SERVER_PROVIDER_FLAVORS.JELLYFIN, notificationAutoDismissMs: 5000, playheadUpdateIntervalMs: 1000, remoteConfigEnabled: env !== CANONICAL_BACKEND_ENVS.DEV }),
  });
}

/** Provider-wired and cross-SPA deployment config matrix across `dev`, `stg`, `preprod`, and `prod`. */
export const DEFAULT_ROOT_CONFIG: OpenClientRootEnvConfig<OpenClientEnvConfig> =
  /*#__PURE__*/ Object.freeze({
    dev: buildEnvEntry(CANONICAL_BACKEND_ENVS.DEV, 'Development', 'http://localhost:8096', 'https://api-dev.ott.example.com', 'http://localhost:8787', null, 'http://localhost:8787/.well-known/jwks.json', 1.0),
    stg: buildEnvEntry(CANONICAL_BACKEND_ENVS.STG, 'Staging', 'https://jellyfin-stg.example.com', 'https://api-stg.ott.example.com', 'https://security-stg.example.com', 'https://ops-stg.example.com/v1/ops/signals', 'https://security-stg.example.com/.well-known/jwks.json', 0.5),
    preprod: buildEnvEntry(CANONICAL_BACKEND_ENVS.PREPROD, 'Pre-Production', 'https://jellyfin-preprod.example.com', 'https://api-preprod.ott.example.com', 'https://security-preprod.example.com', 'https://ops-preprod.example.com/v1/ops/signals', 'https://security-preprod.example.com/.well-known/jwks.json', 0.25),
    prod: buildEnvEntry(CANONICAL_BACKEND_ENVS.PROD, 'Production', 'https://jellyfin.example.com', 'https://api.ott.example.com', 'https://security.example.com', PROD_OPS_URL, PROD_JWKS_URL, 0.1),
  });
