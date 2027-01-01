import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildDefaultDeployments,
  CLIENT_ENV_CONFIG_JSON_SCHEMA,
  CLIENT_ENV_CONFIG_SCHEMA_VERSION,
  DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP,
  DEFAULT_ENV_ALLOWLIST,
  DEFAULT_ROOT_CONFIG,
  DEFAULT_URL_TO_CLIENT_ENV_MAP,
  JELLYFIN_CAPABILITIES,
  resolveProviderCapabilities,
  STREAMING_OTT_CAPABILITIES,
} from '../index.ts';

describe('backend-contract/envDefaults & providerCapabilities', () => {
  it('exposes canonical provider capabilities without adapter duplication', () => {
    assert.equal(JELLYFIN_CAPABILITIES.qrPairing, true);
    assert.equal(JELLYFIN_CAPABILITIES.serverAdmin, true);
    assert.equal(STREAMING_OTT_CAPABILITIES.concurrentStreamLease, true);
    assert.equal(STREAMING_OTT_CAPABILITIES.multiProfile, true);
    assert.equal(resolveProviderCapabilities('jellyfin'), JELLYFIN_CAPABILITIES);
    assert.equal(resolveProviderCapabilities('streaming-ott'), STREAMING_OTT_CAPABILITIES);
    assert.equal(Object.keys(JELLYFIN_CAPABILITIES).length, 20);
  });

  it('exposes schema constants, allowlist, deployments, and 4-tier root config', () => {
    assert.equal(CLIENT_ENV_CONFIG_SCHEMA_VERSION, '1.0.0');
    assert.equal(CLIENT_ENV_CONFIG_JSON_SCHEMA.properties.schemaVersion.const, '1.0.0');
    assert.ok(DEFAULT_ENV_ALLOWLIST.includes('OPENCLIENT_BACKEND_ENV'));
    assert.ok(DEFAULT_URL_TO_CLIENT_ENV_MAP.length >= 12);
    assert.equal(DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP['workbench_prod'], 'prod');

    const prod = DEFAULT_ROOT_CONFIG['prod']!;
    assert.equal(prod.providers.jellyfin.capabilities, JELLYFIN_CAPABILITIES);
    assert.equal(prod.providers.ott.capabilities, STREAMING_OTT_CAPABILITIES);
    assert.deepEqual(
      buildDefaultDeployments('prod', prod.providers.platform.opsSignalsEndpointUrl, prod.providers.platform.jwksUrl)['platform-demos'].subpaths,
      ['/', '/defense/', '/finance/', '/bio/'],
    );
  });
});
