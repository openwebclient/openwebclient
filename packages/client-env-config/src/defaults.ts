import type { SavedServerProfile } from '@openwebclient/backend-contract/serverRegistry';
import {
  DEFAULT_JELLYFIN_ENV_CAPABILITIES,
  DEFAULT_OTT_ENV_CAPABILITIES,
} from './defaultCapabilities.ts';
import { buildDefaultDeployments } from './defaultDeployments.ts';
import type {
  CanonicalBackendEnvId,
  ClientEnvToBackendEnvMap,
  OpenClientEnvConfig,
  OpenClientRootEnvConfig,
  UrlToClientEnvMap,
} from './types.ts';

export { DEFAULT_JELLYFIN_ENV_CAPABILITIES, DEFAULT_OTT_ENV_CAPABILITIES };

const IPV4_RE = /^(?:https?:\/\/)?(?!0)(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?::\d+)?(?:\/|$)/;
const PROD_OPS_URL = 'https://dru0yryfj9.execute-api.us-east-1.amazonaws.com/v1/ops/signals';
const PROD_JWKS_URL = 'https://dru0yryfj9.execute-api.us-east-1.amazonaws.com/.well-known/jwks.json';

/** Ordered host URL patterns mapped deterministically to finite-state `ClientEnvId` values. */
export const DEFAULT_URL_TO_CLIENT_ENV_MAP: UrlToClientEnvMap = /*#__PURE__*/ Object.freeze([
  { urlRegex: /tv-webos-prd|openwebclient\.org\/webos/, clientEnv: 'tv_webos_prod' },
  { urlRegex: /tv-tizen-prd|openwebclient\.org\/tizen/, clientEnv: 'tv_tizen_prod' },
  { urlRegex: /workbench-prd|^https?:\/\/openwebclient-workbench\.web\.app(?:\/|$)/, clientEnv: 'workbench_prod' },
  { urlRegex: /^https?:\/\/build-once-spa-platform\.web\.app(?:\/|$)/, clientEnv: 'platform_prod' },
  { urlRegex: /^https?:\/\/(?:bbcawodu-portfolio\.web\.app|bradleyawodu\.com)(?:\/|$)/, clientEnv: 'portfolio_prod' },
  { urlRegex: /^https?:\/\/(?:www\.)?openwebclient\.org\/pre/, clientEnv: 'preprod' },
  { urlRegex: /^https?:\/\/(?:www\.)?openwebclient-media\.web\.app\/pre/, clientEnv: 'preprod' },
  { urlRegex: /^https?:\/\/(?:www\.)?openwebclient\.org(?:\/|$)/, clientEnv: 'prod' },
  { urlRegex: /^https?:\/\/openwebclient-media\.web\.app(?:\/|$)/, clientEnv: 'prod' },
  { urlRegex: /--pr-\d+|(?:^|[-.])sbx(?:[-.]|$)/, clientEnv: 'sbx' },
  { urlRegex: /(?:^|[/.])stage\.|^https?:\/\/pre\.|-stg(?:[.-]|$)/, clientEnv: 'stg' },
  { urlRegex: /-dev(?:[.-]|$)|^https?:\/\/dev\./, clientEnv: 'dev' },
  { urlRegex: /localhost|127\.0\.0\.1/, clientEnv: 'local' },
  { urlRegex: IPV4_RE, clientEnv: 'local' },
]);

/** Default projection from every `ClientEnvId` container state onto a backend environment tier. */
export const DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP: ClientEnvToBackendEnvMap =
  /*#__PURE__*/ Object.freeze({
    local: 'stg',
    sbx: 'stg',
    dev: 'dev',
    stg: 'stg',
    preprod: 'preprod',
    prod: 'prod',
    tv_webos_prod: 'prod',
    tv_tizen_prod: 'prod',
    workbench_prod: 'prod',
    platform_prod: 'prod',
    portfolio_prod: 'prod',
  });

function buildEnvEntry(
  env: CanonicalBackendEnvId,
  label: string,
  jellyfinUrl: string,
  ottUrl: string,
  securityPlaneUrl: string,
  opsSignalsUrl: string | null,
  jwksUrl: string,
  metricsSampleRate: number,
): OpenClientEnvConfig {
  const servers: ReadonlyArray<SavedServerProfile> = Object.freeze([
    Object.freeze({ id: `jellyfin-${env}`, name: `OpenClient Jellyfin (${label})`, url: jellyfinUrl, flavor: 'jellyfin' }),
    Object.freeze({ id: `ott-${env}`, name: `OpenClient OTT (${label})`, url: ottUrl, flavor: 'ott' }),
  ]);

  return Object.freeze({
    env,
    label,
    providers: Object.freeze({
      jellyfin: Object.freeze({
        serverUrl: jellyfinUrl,
        clientName: 'OpenClient Media',
        deviceName: 'Browser Client',
        version: '0.1.30',
        capabilities: DEFAULT_JELLYFIN_ENV_CAPABILITIES,
      }),
      ott: Object.freeze({
        baseUrl: ottUrl,
        clientId: `openclient-web-${env}`,
        capabilities: DEFAULT_OTT_ENV_CAPABILITIES,
      }),
      platform: Object.freeze({
        securityPlaneBaseUrl: securityPlaneUrl,
        opsSignalsEndpointUrl: opsSignalsUrl,
        jwksUrl,
        metricsSampleRate,
      }),
    }),
    deployments: buildDefaultDeployments(env, opsSignalsUrl, jwksUrl),
    servers,
    defaults: Object.freeze({
      defaultBackendFlavor: 'jellyfin',
      notificationAutoDismissMs: 5000,
      playheadUpdateIntervalMs: 1000,
      remoteConfigEnabled: env !== 'dev',
    }),
  });
}

/** Provider-wired and cross-SPA deployment config matrix across `dev`, `stg`, `preprod`, and `prod`. */
export const DEFAULT_ROOT_CONFIG: OpenClientRootEnvConfig<OpenClientEnvConfig> =
  /*#__PURE__*/ Object.freeze({
    dev: buildEnvEntry('dev', 'Development', 'http://localhost:8096', 'https://api-dev.ott.example.com', 'http://localhost:8787', null, 'http://localhost:8787/.well-known/jwks.json', 1.0),
    stg: buildEnvEntry('stg', 'Staging', 'https://jellyfin-stg.example.com', 'https://api-stg.ott.example.com', 'https://security-stg.example.com', 'https://ops-stg.example.com/v1/ops/signals', 'https://security-stg.example.com/.well-known/jwks.json', 0.5),
    preprod: buildEnvEntry('preprod', 'Pre-Production', 'https://jellyfin-preprod.example.com', 'https://api-preprod.ott.example.com', 'https://security-preprod.example.com', 'https://ops-preprod.example.com/v1/ops/signals', 'https://security-preprod.example.com/.well-known/jwks.json', 0.25),
    prod: buildEnvEntry('prod', 'Production', 'https://jellyfin.example.com', 'https://api.ott.example.com', 'https://security.example.com', PROD_OPS_URL, PROD_JWKS_URL, 0.1),
  });
