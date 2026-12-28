export type PackageSourceKind =
  | { type: 'domain'; subdir: 'core' | 'platform' }
  | { type: 'domain-slice'; domain: 'backend' | 'media' | 'primitives' | 'data-types' | 'ui-tokens' | 'ui-chrome'; files?: ReadonlyArray<string>; subdirs: ReadonlyArray<string> }
  | { type: 'ui-kit'; subdirs: ReadonlyArray<string> }
  | { type: 'component-family'; subdirs: ReadonlyArray<string> };

/** Publishable `@openwebclient/*` package descriptor defining source layout, subpath exports, and dependency graph. */
export interface ComponentPackageSpec {
  readonly id: string;
  readonly name: string;
  readonly dirName: string;
  readonly description: string;
  readonly source: PackageSourceKind;
  readonly internalDeps: ReadonlyArray<string>;
  readonly externalDeps: Readonly<Record<string, string>>;
  readonly subpathExports?: Readonly<Record<string, string>>;
}

export const COMPONENT_PACKAGE_SCOPE = '@openwebclient';

const BOSP_RUNTIME_DEP: Readonly<Record<string, string>> = { '@build-once-spa/runtime-base-path': '^0.1.2' };
const SHAKA_DEP: Readonly<Record<string, string>> = { 'shaka-player': '^5.3.8' };
const NO_DEPS: Readonly<Record<string, string>> = {};

const RAW_SPECS: ReadonlyArray<ComponentPackageSpec> = [
  {
    id: 'data-types', name: '@openwebclient/data-types', dirName: 'data-types',
    description: 'Zero-dependency Wave-0 TypeScript contracts for media, backend, environment config, reactive config, runtime interfaces, L0/L1, and player ports.',
    source: { type: 'domain-slice', domain: 'data-types', subdirs: ['env', 'l1'] }, internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'primitives', name: '@openwebclient/primitives', dirName: 'primitives',
    description: 'Zero-dependency Wave-0 isomorphic runtime helpers (guards, HTML escaping, semver, FNV-1a/constant-time compare, JSON, HTTP backoff, redaction).',
    source: { type: 'domain-slice', domain: 'primitives', subdirs: [] }, internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-tokens', name: '@openwebclient/ui-tokens', dirName: 'ui-tokens',
    description: 'Wave-0 zero-backend design tokens, constructable stylesheet adopter, theme presets & display polarity.',
    source: { type: 'domain-slice', domain: 'ui-tokens', subdirs: ['styles', 'theme'] }, internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'media-books', name: '@openwebclient/media-books', dirName: 'media-books',
    description: 'Opt-in zero-dependency binary CBZ/EPUB/PDF archive decoders with ZIP-slip guards.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['books'] }, internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'middleware', name: '@openwebclient/middleware', dirName: 'middleware',
    description: 'Self-hostable HTTPS/WSS LAN Jellyfin gateway, RFC 6455 WS tunnel, manifest rewriter, circuit-breaker, CLI bridge & browser SDK.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['client', 'gateway', 'protocol', 'cli'] }, internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'core', name: '@openwebclient/core', dirName: 'core',
    description: 'EventBus, reactive signals/store, router, i18n, error manager, consent, telemetry, PWA SW generator, SSR & WCAG audit.',
    source: { type: 'domain', subdir: 'core' },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives'],
    externalDeps: { ...BOSP_RUNTIME_DEP, '@build-once-spa/client-router': '^0.1.0' },
  },
  {
    id: 'platform', name: '@openwebclient/platform', dirName: 'platform',
    description: '14-target DeviceContext, LRUD/Gamepad input, spatial nav, OEM hooks/TTS, Tizen/webOS/Console IAP billing & automation.',
    source: { type: 'domain', subdir: 'platform' },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives'], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'backend-contract', name: '@openwebclient/backend-contract', dirName: 'backend-contract',
    description: 'MediaBackendContract, HTTP client/sanitizer, L0/L1 protocols, ServerRegistry & InMemory test adapter.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['inMemory', 'l0', 'l1', 'conformance'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-kit', name: '@openwebclient/ui-kit', dirName: 'ui-kit',
    description: 'BaseElement/Shadow DOM utilities, lazyComponentRegistry, and lean atomic/primitive <sbc-*> Web Components.',
    source: { type: 'ui-kit', subdirs: ['atoms', 'primitives'] },
    internalDeps: ['@openwebclient/primitives', '@openwebclient/ui-tokens'], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'ui-chrome', name: '@openwebclient/ui-chrome', dirName: 'ui-chrome',
    description: 'Opt-in walk-in SPA chrome, display-matrix layout orchestration, inspector, DevTools overlay, guided tour, persona lens & glossary.',
    source: { type: 'domain-slice', domain: 'ui-chrome', subdirs: ['layout', 'inspector', 'devtools', 'chrome', 'glossary'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/ui-tokens', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-core', name: '@openwebclient/media-core', dirName: 'media-core',
    description: 'Zero-Shaka playback controller, driver registry, BIF/Trickplay, subtitles, QoE beacons, stream keep-alive, plugins & watchers.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['playback', 'plugins', 'selectors', 'utils', 'watchers', 'jellyfin', 'network'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/core', '@openwebclient/platform'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-ott', name: '@openwebclient/backend-ott', dirName: 'backend-ott',
    description: 'Opt-in Streaming OTT / SVOD backend DI adapter with 401 single-flight refresh, catalog & profile APIs.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['streamingOtt'] },
    internalDeps: ['@openwebclient/backend-contract', '@openwebclient/platform'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-jellyfin', name: '@openwebclient/backend-jellyfin', dirName: 'backend-jellyfin',
    description: 'Opt-in Jellyfin REST + WebSocket /socket backend DI adapter with QuickConnect, Live TV, SyncPlay & admin endpoints.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['jellyfin', 'l0l1', 'syncplay', 'streaming'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/backend-contract', '@openwebclient/platform'], externalDeps: NO_DEPS,
  },
  {
    id: 'client-env-config', name: '@openwebclient/client-env-config', dirName: 'client-env-config',
    description: 'Zero-side-effect finite-state runtime environment evaluator, signed overlay loader & reactive runtimeConfig slice.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: [] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/core', '@openwebclient/backend-contract'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-ads', name: '@openwebclient/media-ads', dirName: 'media-ads',
    description: 'Opt-in VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL client & server-side ad-insertion modules.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['ads'] },
    internalDeps: ['@openwebclient/core', '@openwebclient/media-core'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-shaka', name: '@openwebclient/media-shaka', dirName: 'media-shaka',
    description: 'Opt-in Shaka MSE/EME engine, FairPlay/HDCP/offline DRM & Tizen AVPlay hardware driver.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['shaka', 'drm', 'driver'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core'], externalDeps: SHAKA_DEP,
  },
  {
    id: 'ui-catalog', name: '@openwebclient/ui-catalog', dirName: 'ui-catalog',
    description: 'Catalog discovery rails, virtualized recycler, account/auth/server pickers & compliance/paywall flows.',
    source: { type: 'component-family', subdirs: ['discovery', 'recycler', 'account', 'flows'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/ui-tokens', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/primitives', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-player', name: '@openwebclient/ui-player', dirName: 'ui-player',
    description: 'Composable <sbc-video-player> shell, content-rating bug, live badge, skip button, QoS HUD & BIF preview.',
    source: { type: 'component-family', subdirs: ['video-player'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/ui-tokens', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-ecosystem', name: '@openwebclient/ui-ecosystem', dirName: 'ui-ecosystem',
    description: 'Opt-in streaming ecosystem Web Components with per-vertical subpaths (Live TV, SyncPlay, Music, Books, Admin).',
    source: { type: 'component-family', subdirs: ['ecosystem'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/ui-tokens', '@openwebclient/ui-kit', '@openwebclient/media-core', '@openwebclient/media-books'], externalDeps: NO_DEPS,
  },
  {
    id: 'app-kit', name: '@openwebclient/app-kit', dirName: 'app-kit',
    description: 'Composable SPA application-shell helpers (devtools mount, TV lifecycle, security plane clients, display bridges).',
    source: { type: 'component-family', subdirs: ['shell', 'devtools', 'security'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/middleware', '@openwebclient/ui-chrome', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
];

export const COMPONENT_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> = Object.freeze(RAW_SPECS);
