import type {
  ClientEnvToBackendEnvMap,
  OpenClientRootEnvConfig,
  UrlToClientEnvMap,
} from './types.ts';

/** Machine-readable error code emitted by `@openwebclient/client-env-config` validation failures. */
export type ClientEnvConfigErrorCode =
  | 'INVALID_CLIENT_ENV'
  | 'INVALID_BACKEND_ENV'
  | 'MISSING_CONFIG'
  | 'INVALID_OVERRIDE'
  | 'SCHEMA_VIOLATION'
  | 'SECRET_LEAK_BLOCKED'
  | 'INVALID_OVERLAY_SIGNATURE'
  | 'EXPIRED_OVERLAY';

/** Typed validation or missing-configuration error raised by fail-closed env evaluators. */
export class ClientEnvConfigError extends Error {
  readonly code: ClientEnvConfigErrorCode;

  /** Constructs a typed configuration error with stable `code` and contextual `message`. */
  constructor(code: ClientEnvConfigErrorCode, message: string) {
    super(`@openwebclient/client-env-config [${code}]: ${message}`);
    this.name = 'ClientEnvConfigError';
    this.code = code;
  }
}

/** Validates that every URL matcher references a declared key inside `clientEnvToBackendEnvMap`. */
export function validateUrlToClientEnvMap(
  urlToClientEnvMap: UrlToClientEnvMap,
  clientEnvToBackendEnvMap: ClientEnvToBackendEnvMap,
): void {
  const validClientEnvs = Object.keys(clientEnvToBackendEnvMap);

  for (const mapping of urlToClientEnvMap) {
    if (!(mapping.urlRegex instanceof RegExp)) {
      throw new ClientEnvConfigError(
        'INVALID_CLIENT_ENV',
        `URL mapping entry for "${mapping.clientEnv}" is missing a valid RegExp`,
      );
    }
    if (!validClientEnvs.includes(mapping.clientEnv)) {
      throw new ClientEnvConfigError(
        'INVALID_CLIENT_ENV',
        `${mapping.clientEnv} is not a valid client env. Valid client envs: ${validClientEnvs.join(', ')}`,
      );
    }
  }
}

/** Validates that every backend env value in `clientEnvToBackendEnvMap` has a defined entry in `rootConfig`. */
export function validateClientEnvToBackendEnvMap<TConfig>(
  clientEnvToBackendEnvMap: ClientEnvToBackendEnvMap,
  rootConfig: OpenClientRootEnvConfig<TConfig>,
): void {
  const validBackendEnvs = Object.keys(rootConfig);

  for (const [clientEnv, backendEnv] of Object.entries(clientEnvToBackendEnvMap)) {
    const envValue = typeof backendEnv === 'string' ? backendEnv : '';
    if (!validBackendEnvs.includes(envValue)) {
      throw new ClientEnvConfigError(
        'INVALID_BACKEND_ENV',
        `${envValue} (mapped from ${clientEnv}) is not a valid backend env. Valid backend envs: ${validBackendEnvs.join(', ')}`,
      );
    }
  }
}
