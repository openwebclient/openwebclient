# @openwebclient/client-env-config

Zero-side-effect finite-state runtime environment evaluator, schema-validated cross-SPA deployment config contract, and WebCrypto signed overlay loader (`#156`, `#393`).

## Why It Exists

SPAs built once and promoted across `local`, `sbx` (PR previews), `dev`, `stg`, `preprod`, and `prod` (`workbench`, `media-composer`, `platform-demos`, `portfolio`, Smart TVs) need a single validated config contract with zero module-scope `process.env`/`window` reads, strict env allowlists, fail-closed schema validation, zero leaked secrets in bundles/logs, and cryptographic integrity on edge runtime overlays.

## Public API

- **Types (`./types`):** `BackendEnvId`, `ClientEnvId`, `SpaSurfaceId`, `SpaDeploymentSurfaceConfig`, `UrlToClientEnvMap`, `ClientEnvToBackendEnvMap`, `OpenClientEnvConfig`, `OpenClientRootEnvConfig`, `RuntimeEnvSignals`, `ResolvedClientEnvConfig`
- **Defaults (`./defaults`):** `DEFAULT_URL_TO_CLIENT_ENV_MAP`, `DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP`, `DEFAULT_ROOT_CONFIG`, `DEFAULT_JELLYFIN_ENV_CAPABILITIES`, `DEFAULT_OTT_ENV_CAPABILITIES`, `buildDefaultDeployments`
- **Schema & Serialization (`./schema`):** `CLIENT_ENV_CONFIG_SCHEMA_VERSION`, `CLIENT_ENV_CONFIG_JSON_SCHEMA`, `assertValidEnvConfigSchema`, `validateEnvConfigSchema`, `serializeResolvedConfig`
- **Env Allowlist & Secret Guard (`./allowlist`):** `DEFAULT_ENV_ALLOWLIST`, `extractAllowlistedEnvSignals`, `assertNoEmbeddedSecrets`, `redactSensitiveFields`
- **Signed Edge Overlays (`./overlay`):** `signRuntimeConfigOverlay`, `verifyRuntimeConfigOverlay`, `applyVerifiedRuntimeOverlay`, `SignedRuntimeConfigOverlay`
- **Unified Boot Config (`./boot-config`):** `resolveRuntimeBootConfig`, `renderRuntimeConfigScript`, `OpenClientRuntimeConfig`, `ResolvedRuntimeBootConfig`
- **Evaluators (`./resolver`, `./evaluator`, `./validators`):** `getClientEnvForUrl`, `chooseClientEnvConfig`, `createClientEnvEvaluator`, `ClientEnvConfigError`, `validateUrlToClientEnvMap`, `validateClientEnvToBackendEnvMap`

## Quick Start

```ts
import {
  chooseClientEnvConfig,
  extractAllowlistedEnvSignals,
  resolveRuntimeBootConfig,
  validateEnvConfigSchema,
} from '@openwebclient/client-env-config';

const envSignals = extractAllowlistedEnvSignals(
  { OPENCLIENT_BACKEND_ENV: 'prod' },
  { href: 'https://openwebclient-media.web.app/' },
);
const resolved = chooseClientEnvConfig({ signals: envSignals });
validateEnvConfigSchema(resolved.config);

const boot = resolveRuntimeBootConfig({
  search: '?backend=jellyfin',
  defaultMode: resolved.config.defaults.defaultBackendFlavor,
});
```

## Defaults, Precedence & Fail-Closed Guarantees

1. **Zero ambient `process.env` reads:** `extractAllowlistedEnvSignals` operates strictly on an explicitly passed record and rejects secret-shaped keys (`SECRET_LEAK_BLOCKED`) or unknown keys in strict mode (`INVALID_OVERRIDE`).
2. **Schema & URL protocol validation:** `validateEnvConfigSchema` enforces required provider/deployment fields, `http:`/`https:` URLs (`SCHEMA_VIOLATION`), and numeric bounds.
3. **Signed runtime overlays:** `signRuntimeConfigOverlay` / `verifyRuntimeConfigOverlay` sign canonical JSON payloads with WebCrypto HMAC-SHA256 and reject tampered (`INVALID_OVERLAY_SIGNATURE`) or expired (`EXPIRED_OVERLAY`) payloads.
4. **Precedence:** `backendEnvOverride` > `clientEnvOverride` -> `urlToClientEnvMap` first matching rule -> `'stg'` fallback (unless `failClosed: true` raises `ClientEnvConfigError`).
