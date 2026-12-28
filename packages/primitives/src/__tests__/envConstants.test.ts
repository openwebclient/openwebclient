import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKEND_ENV_LEVELS,
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
  SERVER_PROVIDER_FLAVORS,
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
});
