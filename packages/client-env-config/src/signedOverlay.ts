import { CLIENT_ENV_CONFIG_SCHEMA_VERSION } from '@openwebclient/backend-contract/envDefaults';
import type {
  CanonicalBackendEnvId,
  OpenClientEnvConfig,
  ResolvedClientEnvConfig,
  SignedRuntimeConfigOverlay,
} from '@openwebclient/data-types/env';
import {
  canonicalJsonStringify,
  computeHmacSha256Hex,
  constantTimeHexEqual,
} from '@openwebclient/core/security';
import { assertNoEmbeddedSecrets } from './envAllowlist.ts';
import { validateEnvConfigSchema } from './schema.ts';
import { ClientEnvConfigError } from './validators.ts';

export type { SignedRuntimeConfigOverlay };

const buildSigningMessage = (env: string, issuedAt: string, expiresAt: string | undefined, payload: unknown): string => {
  return canonicalJsonStringify({
    schemaVersion: CLIENT_ENV_CONFIG_SCHEMA_VERSION,
    algorithm: 'HMAC-SHA256',
    env,
    issuedAt,
    ...(expiresAt ? { expiresAt } : {}),
    payload,
  });
};

const safeComputeHmac = async (message: string, secretKey: string): Promise<string> => {
  try {
    return await computeHmacSha256Hex(message, secretKey);
  } catch (err: unknown) {
    throw new ClientEnvConfigError(
      'INVALID_OVERLAY_SIGNATURE',
      err instanceof Error ? err.message : 'HMAC signing failed',
    );
  }
};

/** Signs a clean, secret-free runtime config overlay payload with WebCrypto HMAC-SHA256. */
export const signRuntimeConfigOverlay = async <TPayload extends Record<string, unknown>>(
  payload: TPayload,
  secretKey: string,
  options: { readonly env: CanonicalBackendEnvId; readonly issuedAt?: string; readonly expiresAt?: string },
): Promise<SignedRuntimeConfigOverlay<TPayload>> => {
  if (!secretKey) throw new ClientEnvConfigError('INVALID_OVERLAY_SIGNATURE', 'Signing secretKey must be non-empty');
  assertNoEmbeddedSecrets(payload, 'overlay.payload');

  const issuedAt = options.issuedAt ?? new Date().toISOString();
  const msg = buildSigningMessage(options.env, issuedAt, options.expiresAt, payload);
  const signature = await safeComputeHmac(msg, secretKey);

  return Object.freeze({
    schemaVersion: CLIENT_ENV_CONFIG_SCHEMA_VERSION,
    algorithm: 'HMAC-SHA256',
    env: options.env,
    issuedAt,
    ...(options.expiresAt ? { expiresAt: options.expiresAt } : {}),
    payload,
    signature,
  });
};

/** Verifies HMAC-SHA256 signature, schema version, expiration, and zero-secret rules on an edge overlay. */
export const verifyRuntimeConfigOverlay = async <TPayload extends Record<string, unknown>>(
  overlay: SignedRuntimeConfigOverlay<TPayload>,
  secretKey: string,
  options: { readonly nowMs?: number } = {},
): Promise<TPayload> => {
  if (overlay.schemaVersion !== CLIENT_ENV_CONFIG_SCHEMA_VERSION || overlay.algorithm !== 'HMAC-SHA256') {
    throw new ClientEnvConfigError('INVALID_OVERLAY_SIGNATURE', 'Unsupported overlay schemaVersion or algorithm');
  }
  assertNoEmbeddedSecrets(overlay.payload, 'overlay.payload');

  if (overlay.expiresAt) {
    const expMs = Date.parse(overlay.expiresAt);
    const nowMs = options.nowMs ?? Date.now();
    if (!Number.isFinite(expMs) || nowMs > expMs) {
      throw new ClientEnvConfigError('EXPIRED_OVERLAY', `Runtime config overlay expired at ${overlay.expiresAt}`);
    }
  }

  const msg = buildSigningMessage(overlay.env, overlay.issuedAt, overlay.expiresAt, overlay.payload);
  const expected = await safeComputeHmac(msg, secretKey);
  if (!constantTimeHexEqual(expected, overlay.signature)) {
    throw new ClientEnvConfigError('INVALID_OVERLAY_SIGNATURE', 'Runtime config overlay HMAC signature mismatch');
  }

  return overlay.payload;
};

/** Verifies `overlay` against `resolved.currentBackendEnv` and merges allowed overrides cleanly. */
export const applyVerifiedRuntimeOverlay = async (
  resolved: ResolvedClientEnvConfig<OpenClientEnvConfig>,
  overlay: SignedRuntimeConfigOverlay<Partial<OpenClientEnvConfig>>,
  secretKey: string,
  options: { readonly nowMs?: number } = {},
): Promise<ResolvedClientEnvConfig<OpenClientEnvConfig>> => {
  const payload = await verifyRuntimeConfigOverlay(overlay, secretKey, options);
  if (overlay.env !== resolved.currentBackendEnv) {
    throw new ClientEnvConfigError(
      'INVALID_OVERLAY_SIGNATURE',
      `Overlay env "${overlay.env}" does not match active backend env "${resolved.currentBackendEnv}"`,
    );
  }

  const merged = validateEnvConfigSchema({
    ...resolved.config,
    ...payload,
    providers: { ...resolved.config.providers, ...(payload.providers ?? {}) },
    defaults: { ...resolved.config.defaults, ...(payload.defaults ?? {}) },
  });

  return Object.freeze({ ...resolved, config: merged });
};
