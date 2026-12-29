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
    description: 'Opt-in walk-in SPA chrome, display-matrix layout orchestration, inspector, DevTools overlay, guided tour, persona lens & glossary.',
    source: { type: 'domain-slice', domain: 'ui-chrome', subdirs: ['layout', 'inspector', 'devtools', 'chrome', 'glossary'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/ui-tokens', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-catalog', name: '@openwebclient/ui-catalog', dirName: 'ui-catalog',
    description: 'Catalog discovery rails, virtualized recycler, photo viewer, community, downloads, account pickers & compliance flows.',
    source: { type: 'component-family', subdirs: ['discovery', 'recycler', 'account', 'flows', 'photos', 'community', 'downloads'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/ui-tokens', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/primitives', '@openwebclient/ui-kit'],
    externalDeps: { '@build-once-spa/math': '^0.2.0' },
  },
  {
    id: 'ui-player', name: '@openwebclient/ui-player', dirName: 'ui-player',
    description: 'Composable <sbc-video-player> shell, cast picker, subtitle previewer, content-rating bug, live badge, skip button, QoS HUD & BIF preview.',
    source: { type: 'component-family', subdirs: ['video-player', 'cast', 'subtitlePreviewer'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/ui-tokens', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/media-core', '@openwebclient/media-parsers', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-admin', name: '@openwebclient/ui-admin', dirName: 'ui-admin',
    description: 'Opt-in server administration Web Components (<sbc-admin-dashboard>, <sbc-server-admin-console>, <sbc-setup-wizard>).',
    source: { type: 'component-family', subdirs: ['admin'] },
    internalDeps: ['@openwebclient/ui-tokens', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-live', name: '@openwebclient/ui-live', dirName: 'ui-live',
    description: 'Opt-in Live TV EPG/IPTV tuner, broadcast countdown, and SyncPlay watch-party Web Components.',
    source: { type: 'component-family', subdirs: ['live'] },
    internalDeps: ['@openwebclient/primitives', '@openwebclient/media-core', '@openwebclient/media-parsers', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-books', name: '@openwebclient/ui-books', dirName: 'ui-books',
    description: 'Opt-in CBZ/EPUB/PDF book and RTL manga reader Web Component (<sbc-book-reader>).',
    source: { type: 'component-family', subdirs: ['books'] },
    internalDeps: ['@openwebclient/media-books', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'ui-music', name: '@openwebclient/ui-music', dirName: 'ui-music',
    description: 'Opt-in music hub, synced lyrics/audiobook chapter browser, and audio mini-player Web Components.',
    source: { type: 'component-family', subdirs: ['music'] },
    internalDeps: ['@openwebclient/ui-tokens', '@openwebclient/media-core', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
  {
    id: 'app-kit', name: '@openwebclient/app-kit', dirName: 'app-kit',
    description: 'Composable SPA application-shell helpers (devtools mount, TV lifecycle, security plane clients, display bridges).',
    source: { type: 'component-family', subdirs: ['shell', 'devtools', 'security'] },
    internalDeps: ['@openwebclient/data-types', '@openwebclient/primitives', '@openwebclient/core', '@openwebclient/platform', '@openwebclient/middleware', '@openwebclient/ui-chrome', '@openwebclient/ui-kit'], externalDeps: NO_DEPS,
  },
]);
