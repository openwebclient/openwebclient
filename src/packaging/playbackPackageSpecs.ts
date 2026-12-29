import type { ComponentPackageSpec } from './packageSpecs.ts';

const SHAKA_DEP: Readonly<Record<string, string>> = { 'shaka-player': '^5.3.8' };
const NO_DEPS: Readonly<Record<string, string>> = {};

export const PLAYBACK_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> = Object.freeze([
  {
    id: 'playback-drm', name: '@openwebclient/playback-drm', dirName: 'playback-drm',
    description: 'Zero-Shaka EME/FairPlay DRM controller, license exchange, HDCP resolution caps, and offline license manager.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['drm'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/core', '@openwebclient/platform'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-steering', name: '@openwebclient/playback-steering', dirName: 'playback-steering',
    description: 'Zero-Shaka Multi-CDN content steering engine, CMSD header parser, and steering manifest parser.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['steering'] },
    internalDeps: ['@openwebclient/core'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-core', name: '@openwebclient/playback-core', dirName: 'playback-core',
    description: 'Zero-Shaka playback core: stream engine contract, timeout/resilience guards, gap recovery, QoS tracker, native text tracks, and custom ABR controller.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['abr'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core', '@openwebclient/playback-drm'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-driver-native', name: '@openwebclient/playback-driver-native', dirName: 'playback-driver-native',
    description: 'Zero-Shaka native HTML5 <video> element driver and Samsung Tizen webapis.avplay hardware driver.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['driver'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core', '@openwebclient/playback-core'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-driver-shaka', name: '@openwebclient/playback-driver-shaka', dirName: 'playback-driver-shaka',
    description: 'Opt-in Shaka Player DASH/HLS engine adapter, stream engine, prefetch cache hook, quality ceiling, and config builder.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['shaka'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core', '@openwebclient/playback-core'], externalDeps: SHAKA_DEP,
  },
  {
    id: 'media-shaka', name: '@openwebclient/media-shaka', dirName: 'media-shaka',
    description: 'Opt-in Shaka MSE/EME engine, FairPlay/HDCP/offline DRM & Tizen AVPlay hardware driver.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['driver'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core', '@openwebclient/playback-core', '@openwebclient/playback-driver-native', '@openwebclient/playback-driver-shaka', '@openwebclient/playback-drm', '@openwebclient/playback-steering'], externalDeps: SHAKA_DEP,
  },
]);
