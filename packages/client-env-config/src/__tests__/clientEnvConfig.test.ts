import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  chooseClientEnvConfig,
  ClientEnvConfigError,
  createClientEnvEvaluator,
  DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP,
  DEFAULT_JELLYFIN_ENV_CAPABILITIES,
  DEFAULT_OTT_ENV_CAPABILITIES,
  DEFAULT_ROOT_CONFIG,
  getClientEnvForUrl,
  type OpenClientEnvConfig,
  type OpenClientRootEnvConfig,
  validateClientEnvToBackendEnvMap,
  validateUrlToClientEnvMap,
} from '../index.ts';

describe('@openwebclient/client-env-config (#156)', () => {
  it('resolves finite-state client and backend envs across localhost, IPv4, PR previews, dev, stg, preprod, and prod URLs', () => {
    const cases: ReadonlyArray<readonly [string, string, string]> = [
      ['http://localhost:4173/', 'local', 'stg'],
      ['http://192.168.1.42:8080/', 'local', 'stg'],
      ['https://openwebclient-workbench--pr-156-abc.web.app/', 'sbx', 'stg'],
      ['https://openclient-dev.example.com/', 'dev', 'dev'],
      ['https://stage.openclient.example.com/', 'stg', 'stg'],
      ['https://openwebclient-media.web.app/prewebos/', 'preprod', 'preprod'],
      ['https://openwebclient.org/pre', 'preprod', 'preprod'],
      ['https://openwebclient-media.web.app/', 'prod', 'prod'],
      ['https://openwebclient.org/tizen', 'tv_tizen_prod', 'prod'],
      ['https://openwebclient.org/webos', 'tv_webos_prod', 'prod'],
      ['https://openwebclient-workbench.web.app/', 'workbench_prod', 'prod'],
    ];

    for (const [href, expectedClient, expectedBackend] of cases) {
      const resolved = chooseClientEnvConfig({ signals: { href } });
      assert.equal(resolved.schemaVersion, '1.0.0');
      assert.equal(resolved.currentClientEnv, expectedClient, `href ${href}`);
      assert.equal(resolved.currentBackendEnv, expectedBackend, `href ${href}`);
      assert.equal(resolved.config, DEFAULT_ROOT_CONFIG[resolved.currentBackendEnv]);
    }
  });

  it('wires canonical backend provider configs and capabilities for Jellyfin, OTT, and SavedServerProfile lists', () => {
    const evaluator = createClientEnvEvaluator();
    const jfProd = evaluator.getBackendProviderConfig('jellyfin', { href: 'https://openwebclient.org/tizen' });
    const ottDev = evaluator.getBackendProviderConfig('ott', { href: 'https://app-dev.example.com/' });

    assert.equal(jfProd.capabilities, DEFAULT_JELLYFIN_ENV_CAPABILITIES);
    assert.equal(ottDev.capabilities, DEFAULT_OTT_ENV_CAPABILITIES);
    assert.equal(DEFAULT_ROOT_CONFIG['prod']?.servers.length, 2);
    assert.equal(DEFAULT_ROOT_CONFIG['prod']?.servers[0]?.flavor, 'jellyfin');
    assert.equal(DEFAULT_ROOT_CONFIG['prod']?.servers[1]?.flavor, 'ott');
  });

  it('supports custom URL maps, injected overrides, empty/unmatched warnings, and fail-closed vs opt-in fallback', () => {
    const customUrlMap = [
      { urlRegex: /localhost/, clientEnv: 'prod' },
      { urlRegex: /^https:\/\/stage\./, clientEnv: 'stg' },
    ];
    const customRes = chooseClientEnvConfig({
      urlToClientEnvMap: customUrlMap,
      signals: { href: 'http://localhost:5173/' },
    });
    assert.equal(customRes.currentClientEnv, 'prod');
    assert.equal(customRes.currentBackendEnv, 'prod');

    const warnings: Error[] = [];
    assert.equal(
      getClientEnvForUrl(customUrlMap, { href: null, onWarning: (w) => warnings.push(w) }),
      'stg',
    );
    assert.equal(
      getClientEnvForUrl(customUrlMap, { href: 'https://unknown.example.com', onWarning: (w) => warnings.push(w) }),
      'stg',
    );
    assert.equal(warnings.length, 2);

    const brokenRoot: OpenClientRootEnvConfig<OpenClientEnvConfig> = {
      dev: DEFAULT_ROOT_CONFIG['dev']!,
      stg: DEFAULT_ROOT_CONFIG['stg']!,
      preprod: DEFAULT_ROOT_CONFIG['preprod']!,
    };
    assert.throws(
      () =>
        chooseClientEnvConfig({
          urlToClientEnvMap: customUrlMap,
          rootConfig: brokenRoot,
          signals: { href: 'http://localhost:5173/' },
        }),
      ClientEnvConfigError,
    );

    const fallbackWarnings: Error[] = [];
    const fallbackRes = chooseClientEnvConfig({
      urlToClientEnvMap: customUrlMap,
      rootConfig: brokenRoot,
      signals: { href: 'http://localhost:5173/' },
      failClosed: false,
      onWarning: (w) => fallbackWarnings.push(w),
    });
    assert.equal(fallbackRes.currentBackendEnv, 'stg');
    assert.equal(fallbackRes.source, 'fallback');
    assert.equal(fallbackWarnings.length, 1);

    const overrideRes = chooseClientEnvConfig({
      signals: { href: 'http://localhost:3000/', backendEnvOverride: 'preprod' },
    });
    assert.equal(overrideRes.currentBackendEnv, 'preprod');
    assert.equal(overrideRes.source, 'override');

    assert.throws(
      () =>
        validateUrlToClientEnvMap(
          [{ urlRegex: /bad/, clientEnv: 'missing' }],
          DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP,
        ),
      ClientEnvConfigError,
    );
    assert.throws(
      () =>
        validateClientEnvToBackendEnvMap(
          { ...DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP, dev: 'ghost' },
          DEFAULT_ROOT_CONFIG,
        ),
      ClientEnvConfigError,
    );
  });
});
