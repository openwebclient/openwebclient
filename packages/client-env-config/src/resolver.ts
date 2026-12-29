import {
  CANONICAL_CLIENT_ENVS,
  DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP,
  DEFAULT_ROOT_CONFIG,
  DEFAULT_URL_TO_CLIENT_ENV_MAP,
} from './defaults.ts';
import type {
  BackendEnvId,
  ChooseClientEnvConfigOptions,
  ClientEnvId,
  OpenClientEnvConfig,
  OpenClientRootEnvConfig,
  ResolvedClientEnvConfig,
  UrlToClientEnvMap,
} from './types.ts';
import {
  ClientEnvConfigError,
  validateClientEnvToBackendEnvMap,
  validateUrlToClientEnvMap,
} from './validators.ts';

const readDefaultBrowserHref = (): string | null => {
  return typeof globalThis !== 'undefined' && 'location' in globalThis
    ? (typeof globalThis.location?.href === 'string' ? globalThis.location.href : null)
    : null;
};

const readOptionalConfig = <TConfig>(record: OpenClientRootEnvConfig<TConfig>, key: string): TConfig | undefined => {
  return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
};

const findMatchingClientEnv = (href: string | null | undefined, urlToClientEnvMap: UrlToClientEnvMap): ClientEnvId | null => {
  if (!href) return null;
  for (const entry of urlToClientEnvMap) {
    if (entry.urlRegex.test(href)) return entry.clientEnv;
  }
  return null;
};

/** Deterministically resolves the finite-state client env for `href`, falling back to `fallbackClientEnv`. */
export const getClientEnvForUrl = (
  urlToClientEnvMap: UrlToClientEnvMap = DEFAULT_URL_TO_CLIENT_ENV_MAP,
  options: {
    readonly href?: string | null;
    readonly fallbackClientEnv?: ClientEnvId;
    readonly onWarning?: (warning: Error) => void;
  } = {},
): ClientEnvId => {
  const href = options.href !== undefined ? options.href : readDefaultBrowserHref();
  const fallback: ClientEnvId = options.fallbackClientEnv ?? CANONICAL_CLIENT_ENVS.STG;
  const matched = findMatchingClientEnv(href, urlToClientEnvMap);
  if (matched !== null) return matched;

  const reason = href
    ? `No client env matched URL "${href}"; using "${fallback}"`
    : `Host href is empty; using "${fallback}"`;
  options.onWarning?.(new ClientEnvConfigError('INVALID_CLIENT_ENV', reason));
  return fallback;
};

const resolveWithFailure = <TConfig>(
  error: ClientEnvConfigError,
  failClosed: boolean,
  rootConfig: OpenClientRootEnvConfig<TConfig>,
  fallbackBackend: BackendEnvId,
  clientEnv: ClientEnvId,
  onWarning?: (warning: Error) => void,
): ResolvedClientEnvConfig<TConfig> => {
  if (failClosed) throw error;
  onWarning?.(error);
  const fbConfig = readOptionalConfig(rootConfig, fallbackBackend);
  if (!fbConfig) throw error;
  return Object.freeze({
    schemaVersion: '1.0.0',
    config: fbConfig,
    currentClientEnv: clientEnv,
    currentBackendEnv: fallbackBackend,
    source: 'fallback',
  });
};

/** Evaluates host URL rules, optional explicit overrides, and backend provider config on demand. */
export function chooseClientEnvConfig<TConfig = OpenClientEnvConfig>(
  options: ChooseClientEnvConfigOptions<TConfig> & { readonly rootConfig: OpenClientRootEnvConfig<TConfig> },
): ResolvedClientEnvConfig<TConfig>;
export function chooseClientEnvConfig(
  options?: ChooseClientEnvConfigOptions<OpenClientEnvConfig>,
): ResolvedClientEnvConfig<OpenClientEnvConfig>;
export function chooseClientEnvConfig<TConfig>(
  options: ChooseClientEnvConfigOptions<TConfig> = {},
): ResolvedClientEnvConfig<TConfig> | ResolvedClientEnvConfig<OpenClientEnvConfig> {
  if (!options.rootConfig) {
    return chooseClientEnvConfigWithRoot({ ...options, rootConfig: DEFAULT_ROOT_CONFIG });
  }
  return chooseClientEnvConfigWithRoot({ ...options, rootConfig: options.rootConfig });
}

const chooseClientEnvConfigWithRoot = <TConfig>(
  options: ChooseClientEnvConfigOptions<TConfig> & { readonly rootConfig: OpenClientRootEnvConfig<TConfig> },
): ResolvedClientEnvConfig<TConfig> => {
  const urlMap = options.urlToClientEnvMap ?? DEFAULT_URL_TO_CLIENT_ENV_MAP;
  const backendMap = options.clientEnvToBackendEnvMap ?? DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP;
  const rootConfig = options.rootConfig;
  const failClosed = options.failClosed ?? true;
  const fallbackBackend: BackendEnvId = options.fallbackEnv ?? 'stg';

  try {
    validateUrlToClientEnvMap(urlMap, backendMap);
    validateClientEnvToBackendEnvMap(backendMap, rootConfig);
  } catch (err: unknown) {
    const error = err instanceof ClientEnvConfigError ? err : new ClientEnvConfigError('MISSING_CONFIG', String(err));
    return resolveWithFailure(error, failClosed, rootConfig, fallbackBackend, fallbackBackend, options.onWarning);
  }

  const href = options.signals?.href !== undefined ? options.signals.href : readDefaultBrowserHref();
  const matchedClientEnv = findMatchingClientEnv(href, urlMap);
  const baseClientEnv: ClientEnvId = matchedClientEnv ?? 'stg';
  if (matchedClientEnv === null) {
    options.onWarning?.(new ClientEnvConfigError('INVALID_CLIENT_ENV', href ? `No client env matched URL "${href}"; using "stg"` : 'Host href is empty; using "stg"'));
  }

  const rawClientOverride = options.signals?.clientEnvOverride?.trim();
  const rawBackendOverride = options.signals?.backendEnvOverride?.trim();
  let currentClientEnv: ClientEnvId = baseClientEnv;
  if (rawClientOverride) {
    if (!Object.prototype.hasOwnProperty.call(backendMap, rawClientOverride)) {
      return resolveWithFailure(new ClientEnvConfigError('INVALID_OVERRIDE', `Unsupported clientEnvOverride "${rawClientOverride}"`), failClosed, rootConfig, fallbackBackend, baseClientEnv, options.onWarning);
    }
    currentClientEnv = rawClientOverride;
  }

  let currentBackendEnv: BackendEnvId = backendMap[currentClientEnv] ?? fallbackBackend;
  let source: 'override' | 'url-rule' | 'fallback' = rawClientOverride ? 'override' : matchedClientEnv !== null ? 'url-rule' : 'fallback';
  if (rawBackendOverride) {
    if (!Object.prototype.hasOwnProperty.call(rootConfig, rawBackendOverride)) {
      return resolveWithFailure(new ClientEnvConfigError('INVALID_OVERRIDE', `Unsupported backendEnvOverride "${rawBackendOverride}"`), failClosed, rootConfig, fallbackBackend, currentClientEnv, options.onWarning);
    }
    currentBackendEnv = rawBackendOverride;
    source = 'override';
  }

  const selectedConfig = readOptionalConfig(rootConfig, currentBackendEnv);
  if (!selectedConfig) {
    return resolveWithFailure(new ClientEnvConfigError('MISSING_CONFIG', `Missing backend config for "${currentBackendEnv}"`), failClosed, rootConfig, fallbackBackend, currentClientEnv, options.onWarning);
  }

  return Object.freeze({ schemaVersion: '1.0.0', config: selectedConfig, currentClientEnv, currentBackendEnv, source });
};
