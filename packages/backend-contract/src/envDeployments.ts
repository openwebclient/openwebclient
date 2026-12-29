import type {
  CanonicalBackendEnvId,
  SpaDeploymentSurfaceConfig,
  SpaSurfaceId,
} from '@openwebclient/data-types/env';

const pickOrigin = (env: CanonicalBackendEnvId, prodOrigin: string, slug: string): string => {
  if (env === 'prod') return prodOrigin;
  if (env === 'dev') return 'http://localhost:4173';
  return `https://${slug}-${env}.web.app`;
};

/** Builds consolidated deployment settings for all 4 workspace SPA surfaces in one backend tier. */
export const buildDefaultDeployments = (
  env: CanonicalBackendEnvId,
  opsSignalsUrl: string | null,
  jwksUrl: string,
): Readonly<Record<SpaSurfaceId, SpaDeploymentSurfaceConfig>> => {
  return Object.freeze({
    workbench: Object.freeze({
      canonicalOrigin: pickOrigin(env, 'https://openwebclient-workbench.web.app', 'openwebclient-workbench'),
      themeStorageKey: 'openclient-theme',
      manifestPath: 'version.json',
      opsSignalsEndpointUrl: opsSignalsUrl,
      shakaVendorPath: 'vendor/shaka-player/shaka-player.compiled.js',
    }),
    'media-composer': Object.freeze({
      canonicalOrigin: pickOrigin(env, 'https://openwebclient-media.web.app', 'openwebclient-media'),
      themeStorageKey: 'openclient-theme',
      manifestPath: 'version.json',
      opsSignalsEndpointUrl: opsSignalsUrl,
      runtimeConfigScriptPath: 'openclient-config.js',
      releaseTargetPath: 'release-target.json',
      shakaVendorPath: 'vendor/shaka-player/shaka-player.compiled.js',
    }),
    'platform-demos': Object.freeze({
      canonicalOrigin: pickOrigin(env, 'https://build-once-spa-platform.web.app', 'build-once-spa-platform'),
      themeStorageKey: 'bos-demo-theme',
      manifestPath: 'version.json',
      opsSignalsEndpointUrl: opsSignalsUrl,
      subpaths: Object.freeze(['/', '/defense/', '/finance/', '/bio/']),
    }),
    portfolio: Object.freeze({
      canonicalOrigin: pickOrigin(env, 'https://bbcawodu-portfolio.web.app', 'bbcawodu-portfolio'),
      themeStorageKey: 'ba-portfolio-theme',
      manifestPath: 'version.json',
      opsSignalsEndpointUrl: opsSignalsUrl,
      jwksUrl,
    }),
  });
};
