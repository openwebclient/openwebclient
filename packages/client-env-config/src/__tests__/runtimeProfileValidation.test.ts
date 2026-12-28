import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKEND_ENV_LEVEL_MAP,
  inferBackendEnvLevel,
  normalizeServerConnectionProfile,
  validateRuntimeEndpointUrl,
} from '../runtimeProfileValidation.ts';
import { ClientEnvConfigError } from '../validators.ts';

describe('runtimeProfileValidation (#171)', () => {
  it('validates HTTPS/local transport, maps environment levels, and normalizes profiles', () => {
    assert.equal(BACKEND_ENV_LEVEL_MAP.pr, 'stg');
    assert.equal(BACKEND_ENV_LEVEL_MAP.uat, 'preprod');
    assert.equal(inferBackendEnvLevel('http://127.0.0.1:4173/'), 'local');
    assert.equal(inferBackendEnvLevel('https://openwebclient.org/pre'), 'uat');

    assert.equal(validateRuntimeEndpointUrl('http://127.0.0.1:8096/', 'serverUrl'), 'http://127.0.0.1:8096');
    assert.throws(() => validateRuntimeEndpointUrl('not-a-url', 'serverUrl'), ClientEnvConfigError);
    assert.throws(
      () =>
        normalizeServerConnectionProfile({
          id: 'mw-missing',
          name: 'Missing MW',
          providerKind: 'jellyfin',
          serverUrl: 'https://jf.example.invalid',
          viaMiddleware: true,
          env: 'prod',
        }),
      /middlewareUrl required/,
    );
  });
});
