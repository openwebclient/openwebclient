import { isRecord } from '@openwebclient/core';
import { assertNoEmbeddedSecrets } from './envAllowlist.ts';
import { CLIENT_ENV_CONFIG_SCHEMA_VERSION, validateEnvConfigSchema } from './schema.ts';
import type { CanonicalBackendEnvId, OpenClientEnvConfig, ResolvedClientEnvConfig } from './types.ts';
import { ClientEnvConfigError } from './validators.ts';

/** Signed runtime-config overlay envelope delivered over an untrusted/mutable edge channel. */
export interface SignedRuntimeConfigOverlay<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  readonly schemaVersion: typeof CLIENT_ENV_CONFIG_SCHEMA_VERSION;
  readonly algorithm: 'HMAC-SHA256';
  readonly env: CanonicalBackendEnvId;
  readonly issuedAt: string;
  readonly expiresAt?: string;
  readonly payload: TPayload;
  readonly signature: string;
}

function canonicalStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => canonicalStringify(v)).join(',')}]`;
  if (!isRecord(value)) return JSON.stringify(value);
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`).join(',')}}`;
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function computeHmacHex(message: string, secretKey: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new ClientEnvConfigError('INVALID_OVERLAY_SIGNATURE', 'WebCrypto SubtleCrypto is unavailable for overlay signing');
  }
  const enc = new TextEncoder();
  const key = await subtle.importKey('raw', enc.encode(secretKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function buildSigningMessage(env: string, issuedAt: string, expiresAt: string | undefined, payload: unknown): string {
  return canonicalStringify({
    schemaVersion: CLIENT_ENV_CONFIG_SCHEMA_VERSION,
    algorithm: 'HMAC-SHA256',
    env,
    issuedAt,
    ...(expiresAt ? { expiresAt } : {}),
    payload,
  });
}

/** Signs a clean, secret-free runtime config overlay payload with WebCrypto HMAC-SHA256. */
export async function signRuntimeConfigOverlay<TPayload extends Record<string, unknown>>(
  payload: TPayload,
  secretKey: string,
  options: { readonly env: CanonicalBackendEnvId; readonly issuedAt?: string; readonly expiresAt?: string },
): Promise<SignedRuntimeConfigOverlay<TPayload>> {
  if (!secretKey) throw new ClientEnvConfigError('INVALID_OVERLAY_SIGNATURE', 'Signing secretKey must be non-empty');
  assertNoEmbeddedSecrets(payload, 'overlay.payload');

  const issuedAt = options.issuedAt ?? new Date().toISOString();
  const msg = buildSigningMessage(options.env, issuedAt, options.expiresAt, payload);
  const signature = await computeHmacHex(msg, secretKey);

  return Object.freeze({
    schemaVersion: CLIENT_ENV_CONFIG_SCHEMA_VERSION,
    algorithm: 'HMAC-SHA256',
    env: options.env,
    issuedAt,
    ...(options.expiresAt ? { expiresAt: options.expiresAt } : {}),
    payload,
    signature,
  });
}

/** Verifies HMAC-SHA256 signature, schema version, expiration, and zero-secret rules on an edge overlay. */
export async function verifyRuntimeConfigOverlay<TPayload extends Record<string, unknown>>(
  overlay: SignedRuntimeConfigOverlay<TPayload>,
  secretKey: string,
  options: { readonly nowMs?: number } = {},
): Promise<TPayload> {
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
  const expected = await computeHmacHex(msg, secretKey);
  if (!constantTimeHexEqual(expected, overlay.signature)) {
    throw new ClientEnvConfigError('INVALID_OVERLAY_SIGNATURE', 'Runtime config overlay HMAC signature mismatch');
  }

  return overlay.payload;
}

/** Verifies `overlay` against `resolved.currentBackendEnv` and merges allowed overrides cleanly. */
export async function applyVerifiedRuntimeOverlay(
  resolved: ResolvedClientEnvConfig<OpenClientEnvConfig>,
  overlay: SignedRuntimeConfigOverlay<Partial<OpenClientEnvConfig>>,
  secretKey: string,
  options: { readonly nowMs?: number } = {},
): Promise<ResolvedClientEnvConfig<OpenClientEnvConfig>> {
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
}
