import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKEND_ENV_LEVELS,
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
  SERVER_PROVIDER_FLAVORS,
  isBackendEnvLevel,
  isCanonicalBackendEnv,
  isCanonicalClientEnv,
  isServerProviderFlavor,
} from '../envConstants.ts';

describe('primitives/envConstants', () => {
  it('freezes canonical backend, client, deployment-tier, and provider flavor identifiers', () => {
    assert.deepEqual(Object.values(CANONICAL_BACKEND_ENVS), ['dev', 'stg', 'preprod', 'prod']);
    assert.equal(CANONICAL_CLIENT_ENVS.WORKBENCH_PROD, 'workbench_prod');
    assert.equal(CANONICAL_CLIENT_ENVS.SBX, 'sbx');
    assert.deepEqual(Object.values(BACKEND_ENV_LEVELS), ['local', 'dev', 'pr', 'uat', 'prod']);
    assert.equal(SERVER_PROVIDER_FLAVORS.JELLYFIN, 'jellyfin');
    assert.equal(SERVER_PROVIDER_FLAVORS.OTT, 'ott');
  });

  it('guards accept canonical enum values and reject unknown or non-string inputs', () => {
    for (const v of Object.values(CANONICAL_BACKEND_ENVS)) assert.equal(isCanonicalBackendEnv(v), true);
    for (const v of Object.values(CANONICAL_CLIENT_ENVS)) assert.equal(isCanonicalClientEnv(v), true);
    for (const v of Object.values(BACKEND_ENV_LEVELS)) assert.equal(isBackendEnvLevel(v), true);
    for (const v of Object.values(SERVER_PROVIDER_FLAVORS)) assert.equal(isServerProviderFlavor(v), true);
    assert.equal(isCanonicalBackendEnv('unknown'), false);
    assert.equal(isCanonicalClientEnv(null), false);
    assert.equal(isBackendEnvLevel(123), false);
    assert.equal(isServerProviderFlavor(undefined), false);
  });
});
