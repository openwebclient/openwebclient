import { PLAYBACK_PACKAGE_SPECS } from './playbackPackageSpecs.ts';
import { UI_COMPONENT_PACKAGE_SPECS } from './uiPackageSpecs.ts';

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
const BOSP_MATH_DEP: Readonly<Record<string, string>> = { '@build-once-spa/math': '^0.2.0' };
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
    id: 'media-parsers', name: '@openwebclient/media-parsers', dirName: 'media-parsers',
    description: 'Wave-1 zero-DOM media parsers for WebVTT/SRT/ASS subtitles, binary BIF trickplay archives, M3U IPTV playlists, YouTube URLs, and CBZ/EPUB/PDF/ZIP books.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['books'] },
    internalDeps: ['@openwebclient/data-types'], externalDeps: NO_DEPS,
    subpathExports: { './subtitles': './dist/subtitleParser', './bif': './dist/bifParser', './m3u': './dist/parseM3uPlaylist', './youtube': './dist/parseYouTubeUrl', './cbz': './dist/books/cbzDecoder', './epub': './dist/books/epubPdfDecoders', './zip': './dist/books/zipReader' },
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
    externalDeps: { ...BOSP_RUNTIME_DEP, ...BOSP_MATH_DEP, '@build-once-spa/client-router': '^0.1.0' },
  },
  {
    id: 'device-profiles', name: '@openwebclient/device-profiles', dirName: 'device-profiles',
    description: '14-target Smart TV, console, and browser DeviceContext capability profiles, OEM hardware hooks, and TTS bridges.',
    source: { type: 'domain', subdir: 'platform' },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives'], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'platform-billing', name: '@openwebclient/platform-billing', dirName: 'platform-billing',
    description: 'Opt-in Tizen, webOS, Play, and Console IAP store billing adapters behind a unified IapBillingAdapter port.',
    source: { type: 'domain', subdir: 'platform' },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives'], externalDeps: NO_DEPS,
  },
  {
    id: 'platform', name: '@openwebclient/platform', dirName: 'platform',
    description: 'Slim platform runtime: DeviceContext composition, LRUD/Gamepad input, spatial DOM nav, selectors, debug & automation.',
    source: { type: 'domain', subdir: 'platform' },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/device-profiles', '@openwebclient/primitives'], externalDeps: { ...BOSP_RUNTIME_DEP, ...BOSP_MATH_DEP },
  },
  {
    id: 'transport', name: '@openwebclient/transport', dirName: 'transport',
    description: 'Wave-0 resilient JSON HTTP client, AbortSignal/timeout attempt runner, structured HttpApiError, and persistent Jellyfin WebSocket transport.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: [] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives'], externalDeps: NO_DEPS,
    subpathExports: { './http': './dist/httpClient', './socket': './dist/socketClient' },
  },
  {
    id: 'backend-contract', name: '@openwebclient/backend-contract', dirName: 'backend-contract',
    description: 'MediaBackendContract, HTTP retry/sanitizer, L0/L1 protocols & ServerRegistry.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['l0', 'l1'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-mock', name: '@openwebclient/backend-mock', dirName: 'backend-mock',
    description: 'Zero-network InMemory MediaBackendContract adapter, seed catalog, artwork & open comics fixtures.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['inMemory', 'seed'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/backend-contract'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-conformance', name: '@openwebclient/backend-conformance', dirName: 'backend-conformance',
    description: 'Backend contract conformance test runner and deterministic mock conformance provider.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['conformance'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/transport', '@openwebclient/backend-contract', '@openwebclient/backend-mock'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-core', name: '@openwebclient/media-core', dirName: 'media-core',
    description: 'Zero-Shaka playback controller, driver registry, BIF/Trickplay, subtitles, QoE beacons, stream keep-alive & plugins.',
    source: { type: 'domain-slice', domain: 'media', subdirs: ['playback', 'plugins', 'utils', 'network'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/core', '@openwebclient/media-parsers'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-ott', name: '@openwebclient/backend-ott', dirName: 'backend-ott',
    description: 'Opt-in Streaming OTT / SVOD backend DI adapter with 401 single-flight refresh, catalog & profile APIs.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['streamingOtt'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/transport', '@openwebclient/backend-contract'], externalDeps: NO_DEPS,
  },
  {
    id: 'backend-jellyfin', name: '@openwebclient/backend-jellyfin', dirName: 'backend-jellyfin',
    description: 'Opt-in Jellyfin REST + WebSocket /socket backend DI adapter with QuickConnect, Live TV, SyncPlay & admin endpoints.',
    source: { type: 'domain-slice', domain: 'backend', subdirs: ['jellyfin', 'l0l1', 'syncplay', 'streaming'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/transport', '@openwebclient/backend-contract'], externalDeps: NO_DEPS,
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
    internalDeps: ['@openwebclient/core'], externalDeps: NO_DEPS,
  },
  {
    id: 'media-syncplay', name: '@openwebclient/media-syncplay', dirName: 'media-syncplay',
    description: 'Opt-in SyncPlay watch-party room state and playback command controller.',
    source: { type: 'domain-slice', domain: 'media', subdirs: [] },
    internalDeps: ['@openwebclient/core'], externalDeps: NO_DEPS,
    subpathExports: { './syncplay': './dist/syncPlayController', './syncPlayController': './dist/syncPlayController' },
  },
  {
    id: 'subtitle-ass', name: '@openwebclient/subtitle-ass', dirName: 'subtitle-ass',
    description: 'Opt-in lazy WASM libass (JASSUB) ASS/SSA subtitle renderer bridge and DOM fallback.',
    source: { type: 'domain-slice', domain: 'media', subdirs: [] },
    internalDeps: ['@openwebclient/data-types'], externalDeps: NO_DEPS,
    subpathExports: { './assRendererBridge': './dist/assRendererBridge', './lazyJassubLoader': './dist/lazyJassubLoader' },
  },
  ...PLAYBACK_PACKAGE_SPECS,
  ...UI_COMPONENT_PACKAGE_SPECS,
];

export const COMPONENT_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> = Object.freeze(RAW_SPECS);
