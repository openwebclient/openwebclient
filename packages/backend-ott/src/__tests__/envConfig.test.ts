import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_ROOT_CONFIG } from '@openwebclient/client-env-config/defaults';
import {
  OTT_ENV_TIERS,
  isOttEnvTier,
  resolveOttEnvironment,
} from '#ott/index';

describe('OTT environment config resolution (#182)', () => {
  it('exposes frozen OTT_ENV_TIERS enum and isOttEnvTier guard', () => {
    assert.equal(Object.isFrozen(OTT_ENV_TIERS), true);
    assert.deepEqual(Object.values(OTT_ENV_TIERS), ['dev', 'pr', 'uat', 'prod']);
    assert.equal(isOttEnvTier('dev'), true);
    assert.equal(isOttEnvTier('pr'), true);
    assert.equal(isOttEnvTier('uat'), true);
    assert.equal(isOttEnvTier('prod'), true);
    assert.equal(isOttEnvTier('stg'), false);
    assert.equal(isOttEnvTier(null), false);
  });

  it('resolves OTT base URLs, client IDs, security-plane URLs, and JWKS endpoints across dev, pr, uat, and prod', () => {
    const dev = resolveOttEnvironment({ envTier: OTT_ENV_TIERS.DEV });
    assert.equal(dev.envTier, 'dev');
    assert.equal(dev.baseUrl, DEFAULT_ROOT_CONFIG['dev']?.providers.ott.baseUrl);
    assert.equal(dev.jwksUrl, DEFAULT_ROOT_CONFIG['dev']?.providers.platform.jwksUrl);
    assert.equal(dev.clientId, 'openclient-web-dev');

    const pr = resolveOttEnvironment({ envTier: OTT_ENV_TIERS.PR });
    assert.equal(pr.envTier, 'pr');
    assert.equal(pr.baseUrl, DEFAULT_ROOT_CONFIG['stg']?.providers.ott.baseUrl);
    assert.equal(pr.jwksUrl, DEFAULT_ROOT_CONFIG['stg']?.providers.platform.jwksUrl);

    const uat = resolveOttEnvironment({ envTier: OTT_ENV_TIERS.UAT });
    assert.equal(uat.envTier, 'uat');
    assert.equal(uat.baseUrl, DEFAULT_ROOT_CONFIG['preprod']?.providers.ott.baseUrl);
    assert.equal(uat.jwksUrl, DEFAULT_ROOT_CONFIG['preprod']?.providers.platform.jwksUrl);

    const prod = resolveOttEnvironment({ envTier: OTT_ENV_TIERS.PROD });
    assert.equal(prod.envTier, 'prod');
    assert.equal(prod.baseUrl, DEFAULT_ROOT_CONFIG['prod']?.providers.ott.baseUrl);
    assert.equal(prod.jwksUrl, DEFAULT_ROOT_CONFIG['prod']?.providers.platform.jwksUrl);
  });

  it('resolves dynamically from runtime URL signals and supports explicit overrides', () => {
    const fromPrUrl = resolveOttEnvironment({
      signals: { href: 'https://openwebclient--pr-182.web.app/' },
    });
    assert.equal(fromPrUrl.envTier, 'pr');
    assert.equal(fromPrUrl.source, 'url-rule');

    const overridden = resolveOttEnvironment({
      envTier: OTT_ENV_TIERS.PROD,
      baseUrl: 'https://ott-custom.security-plane.example/',
      jwksUrl: 'https://ott-custom.security-plane.example/.well-known/jwks.json',
      clientId: 'custom-ott-client',
    });
    assert.equal(overridden.baseUrl, 'https://ott-custom.security-plane.example');
    assert.equal(overridden.jwksUrl, 'https://ott-custom.security-plane.example/.well-known/jwks.json');
    assert.equal(overridden.clientId, 'custom-ott-client');
  });

  it('rejects unsupported envTier values deterministically', () => {
    const invalidOpts: { envTier?: unknown } = { envTier: 'invalid' };
    assert.throws(
      () => resolveOttEnvironment(invalidOpts as Parameters<typeof resolveOttEnvironment>[0]),
      /Unsupported OTT environment tier/,
    );
  });
});
