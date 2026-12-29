import type { ComponentPackageSpec } from './packageSpecs.ts';

const NO_DEPS: Readonly<Record<string, string>> = {};
const BOSP_RUNTIME_DEP: Readonly<Record<string, string>> = { '@build-once-spa/runtime-base-path': '^0.1.2' };

/** Publishable `@openwebclient/*` UI component and application-shell package descriptors. */
export const UI_COMPONENT_PACKAGE_SPECS: ReadonlyArray<ComponentPackageSpec> = Object.freeze([
  {
    id: 'ui-tokens', name: '@openwebclient/ui-tokens', dirName: 'ui-tokens',
    description: 'Wave-0 zero-backend design tokens, motion/surface foundations, constructable stylesheet adopter & theme presets.',
    source: { type: 'domain-slice', domain: 'ui-tokens', subdirs: ['styles', 'theme'] }, internalDeps: [], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-kit', name: '@openwebclient/ui-kit', dirName: 'ui-kit',
    description: 'BaseElement/Shadow DOM utilities, lazyComponentRegistry, and lean atomic/primitive <sbc-*> Web Components.',
    source: { type: 'ui-kit', subdirs: ['atoms', 'primitives'] },
    internalDeps: ['@openwebclient/primitives', '@openwebclient/ui-tokens'], externalDeps: BOSP_RUNTIME_DEP,
  },
  {
    id: 'ui-chrome', name: '@openwebclient/ui-chrome', dirName: 'ui-chrome',
    description: 'Opt-in walk-in SPA chrome, display-matrix layout orchestration, inspector, DevTools overlay, guided tour, persona lens, error screen & glossary.',
    source: { type: 'domain-slice', domain: 'ui-chrome', subdirs: ['layout', 'inspector', 'devtools', 'chrome', 'glossary'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/ui-tokens', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-recycler', name: '@openwebclient/ui-recycler', dirName: 'ui-recycler',
    description: 'Zero-framework domain-agnostic virtualized rail and sliding-window calculation primitive (<sbc-recycler-rail>).',
    source: { type: 'component-family', subdirs: ['recycler'] },
    internalDeps: ['@openwebclient/primitives', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-reader', name: '@openwebclient/ui-reader', dirName: 'ui-reader',
    description: 'Zero-framework CBZ/EPUB/PDF book reader (<sbc-book-reader>) and photo viewer (<sbc-photo-viewer>) components.',
    source: { type: 'component-family', subdirs: ['books', 'photos'] },
    internalDeps: ['@openwebclient/media-parsers', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-account', name: '@openwebclient/ui-account', dirName: 'ui-account',
    description: 'Zero-framework account, profile, settings, auth, paywall, onboarding, compliance, and server-admin components.',
    source: { type: 'component-family', subdirs: ['account', 'flows', 'admin'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/core', '@openwebclient/platform-billing', '@openwebclient/ui-tokens', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-catalog', name: '@openwebclient/ui-catalog', dirName: 'ui-catalog',
    description: 'Catalog discovery rails, music hub, community, and downloads components.',
    source: { type: 'component-family', subdirs: ['discovery', 'music', 'community', 'downloads'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/ui-tokens', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/primitives', '@openwebclient/ui-kit'],
    externalDeps: { '@build-once-spa/math': '^0.2.0' },
  },
  {
    id: 'ui-player-chrome', name: '@openwebclient/ui-player-chrome', dirName: 'ui-player-chrome',
    description: 'Opt-in OTT player overlays, episode drawer, next-episode, end-slate, QoS HUD, source launcher, audio mini-player, and Live TV / SyncPlay UI.',
    source: { type: 'component-family', subdirs: ['episodeDrawer', 'nextEpisode', 'launcher', 'shortcuts', 'theater', 'cast', 'subtitlePreviewer', 'endSlate', 'audio', 'live'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/media-parsers', '@openwebclient/media-syncplay', '@openwebclient/ui-tokens', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-player', name: '@openwebclient/ui-player', dirName: 'ui-player',
    description: 'Composable <sbc-video-player> shell, content-rating bug, live badge, skip button & BIF preview.',
    source: { type: 'component-family', subdirs: ['video-player'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/ui-tokens', '@openwebclient/media-core', '@openwebclient/media-parsers', '@openwebclient/subtitle-ass', '@openwebclient/ui-kit', '@openwebclient/ui-player-chrome'], externalDeps: NO_DEPS,
  },
  {
    id: 'app-kit', name: '@openwebclient/app-kit', dirName: 'app-kit',
    description: 'Composable SPA application-shell helpers (devtools mount, TV lifecycle, security plane clients, display bridges, catalog watchers/selectors).',
    source: { type: 'component-family', subdirs: ['shell', 'devtools', 'security', 'catalog'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/middleware', '@openwebclient/ui-chrome', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
]);
