import type { ComponentPackageSpec } from './packageSpecs.ts';

const SHAKA_DEP: Readonly<Record<string, string>> = { 'shaka-player': '^5.3.8' };
const NO_DEPS: Readonly<Record<string, string>> = {};

export const PLAYBACK_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> = Object.freeze([
  {
    id: 'playback-drm', name: '@openwebclient/playback-drm', dirName: 'playback-drm',
    description: 'Zero-Shaka EME/FairPlay DRM controller, license exchange, HDCP resolution caps, and offline license manager.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['drm'] },
    internalDeps: ['@openwebclient/data-types'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-steering', name: '@openwebclient/playback-steering', dirName: 'playback-steering',
    description: 'Zero-Shaka Multi-CDN content steering engine, CMSD header parser, and steering manifest parser.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['steering'] },
    internalDeps: ['@openwebclient/data-types'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-core', name: '@openwebclient/playback-core', dirName: 'playback-core',
    description: 'Zero-Shaka playback core: stream engine contract, timeout/resilience guards, gap recovery, QoS tracker, native text tracks, and custom ABR controller.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['abr'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/playback-drm'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-driver-html', name: '@openwebclient/playback-driver-html', dirName: 'playback-driver-html',
    description: 'Zero-Shaka standard HTML5 <video> element playback driver with gap-jump and stall recovery.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['driver'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/media-core', '@openwebclient/playback-core'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-driver-tizen', name: '@openwebclient/playback-driver-tizen', dirName: 'playback-driver-tizen',
    description: 'Zero-Shaka Samsung Tizen webapis.avplay hardware playback driver.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['driver'] },
    internalDeps: ['@openwebclient/data-types'], externalDeps: NO_DEPS,
  },
  {
    id: 'playback-driver-shaka', name: '@openwebclient/playback-driver-shaka', dirName: 'playback-driver-shaka',
    description: 'Opt-in Shaka Player DASH/HLS engine adapter, stream engine, prefetch cache hook, quality ceiling, and config builder.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['shaka'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/media-core', '@openwebclient/playback-core'], externalDeps: SHAKA_DEP,
  },
]);
