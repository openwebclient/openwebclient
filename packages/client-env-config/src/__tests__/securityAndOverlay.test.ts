import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyVerifiedRuntimeOverlay,
  assertNoEmbeddedSecrets,
  chooseClientEnvConfig,
  CLIENT_ENV_CONFIG_JSON_SCHEMA,
  CLIENT_ENV_CONFIG_SCHEMA_VERSION,
  ClientEnvConfigError,
  DEFAULT_ROOT_CONFIG,
  extractAllowlistedEnvSignals,
  type OpenClientEnvConfig,
  redactSensitiveFields,
  renderRuntimeConfigScript,
  resolveRuntimeBootConfig,
  serializeResolvedConfig,
  signRuntimeConfigOverlay,
  validateEnvConfigSchema,
  verifyRuntimeConfigOverlay,
} from '../index.ts';

describe('@openwebclient/client-env-config security, schema, and overlays (#393)', () => {
  it('consolidates deployment surfaces across all 4 SPAs and validates strict JSON schema', () => {
    const prod = DEFAULT_ROOT_CONFIG['prod']!;
    assert.equal(CLIENT_ENV_CONFIG_SCHEMA_VERSION, '1.0.0');
    assert.equal(CLIENT_ENV_CONFIG_JSON_SCHEMA.properties.schemaVersion.const, '1.0.0');
    assert.equal(validateEnvConfigSchema(prod), prod);
    assert.equal(prod.deployments.workbench.canonicalOrigin, 'https://openwebclient-workbench.web.app');
    assert.equal(prod.deployments['media-composer'].runtimeConfigScriptPath, 'openclient-config.js');
    assert.deepEqual(prod.deployments['platform-demos'].subpaths, ['/', '/defense/', '/finance/', '/bio/']);
    assert.equal(prod.deployments.portfolio.themeStorageKey, 'ba-portfolio-theme');

    const platformRes = chooseClientEnvConfig({ signals: { href: 'https://build-once-spa-platform.web.app/finance/' } });
    assert.equal(platformRes.currentClientEnv, 'platform_prod');
    assert.equal(platformRes.currentBackendEnv, 'prod');

    const portfolioRes = chooseClientEnvConfig({ signals: { href: 'https://bbcawodu-portfolio.web.app/' } });
    assert.equal(portfolioRes.currentClientEnv, 'portfolio_prod');
    assert.equal(portfolioRes.currentBackendEnv, 'prod');

    assert.throws(
      () => validateEnvConfigSchema({ ...prod, providers: { ...prod.providers, jellyfin: { ...prod.providers.jellyfin, serverUrl: 'javascript:alert(1)' } } }),
      (err: unknown) => err instanceof ClientEnvConfigError && err.code === 'SCHEMA_VIOLATION',
    );
  });

  it('enforces env allowlists, blocks secret leaks, and produces deterministic redacted serialization', () => {
    const extracted = extractAllowlistedEnvSignals(
      { OPENCLIENT_BACKEND_ENV: 'stg', UNUSED_VAR: 'ignored' },
      { href: 'http://localhost:3000/' },
    );
    assert.equal(extracted.backendEnvOverride, 'stg');

    assert.throws(
      () => extractAllowlistedEnvSignals({ UNALLOWED: '1' }, { strict: true }),
      (err: unknown) => err instanceof ClientEnvConfigError && err.code === 'INVALID_OVERRIDE',
    );
    assert.throws(
      () => extractAllowlistedEnvSignals({ AWS_SECRET_ACCESS_KEY: 'abc' }),
      (err: unknown) => err instanceof ClientEnvConfigError && err.code === 'SECRET_LEAK_BLOCKED',
    );
    assert.throws(
      () => assertNoEmbeddedSecrets({ nested: { token: 'ghp_1234567890abcdefghij123456' } }),
      ClientEnvConfigError,
    );

    const redacted = redactSensitiveFields({ bKey: 'ok', aSecret: 'super-secret', apiToken: 'tok_123' });
    assert.equal(JSON.stringify(redacted), '{"aSecret":"[REDACTED]","apiToken":"[REDACTED]","bKey":"ok"}');

    const resolved = chooseClientEnvConfig({ signals: { href: 'http://localhost:3000/' } });
    assert.equal(serializeResolvedConfig(resolved), serializeResolvedConfig(resolved));
  });

  it('signs and verifies WebCrypto HMAC-SHA256 overlays and resolves XSS-safe boot configs', async () => {
    const resolved = chooseClientEnvConfig({ signals: { href: 'https://openwebclient-media.web.app/' } });
    const secret = 'test-hmac-signing-key-2026';
    const overlayPayload: Partial<OpenClientEnvConfig> = {
      label: 'Prod Canary',
      defaults: { defaultBackendFlavor: 'ott', notificationAutoDismissMs: 3000, playheadUpdateIntervalMs: 1000, remoteConfigEnabled: true },
    };
    const overlay = await signRuntimeConfigOverlay(
      overlayPayload,
      secret,
      { env: 'prod', issuedAt: '2026-12-27T00:00:00.000Z', expiresAt: '2027-01-01T00:00:00.000Z' },
    );
    const verified = await verifyRuntimeConfigOverlay(overlay, secret, { nowMs: Date.parse('2026-12-28T00:00:00.000Z') });
    assert.equal(verified.label, 'Prod Canary');

    const merged = await applyVerifiedRuntimeOverlay(resolved, overlay, secret, { nowMs: Date.parse('2026-12-28T00:00:00.000Z') });
    assert.equal(merged.config.label, 'Prod Canary');
    assert.equal(merged.config.defaults.defaultBackendFlavor, 'ott');

    await assert.rejects(
      () =>
        verifyRuntimeConfigOverlay(
          { ...overlay, payload: { label: 'Tampered' } },
          secret,
          { nowMs: Date.parse('2026-12-28T00:00:00.000Z') },
        ),
      (err: unknown) => err instanceof ClientEnvConfigError && err.code === 'INVALID_OVERLAY_SIGNATURE',
    );
    await assert.rejects(
      () => verifyRuntimeConfigOverlay(overlay, secret, { nowMs: Date.parse('2027-02-01T00:00:00.000Z') }),
      (err: unknown) => err instanceof ClientEnvConfigError && err.code === 'EXPIRED_OVERLAY',
    );

    const boot = resolveRuntimeBootConfig({
      search: '?backend=ott-live&server=/jellyfin&ui=tv',
      origin: 'https://openwebclient-media.web.app',
    });
    assert.deepEqual(boot, { mode: 'ott-live', serverUrl: 'https://openwebclient-media.web.app/jellyfin', uiMode: 'tv' });
    const script = renderRuntimeConfigScript({ backendMode: 'jellyfin', serverUrl: 'https://example.com' });
    assert.ok(script.includes('window.__OPENCLIENT_CONFIG__'));
  });
});
