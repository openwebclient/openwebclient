import type { VisualEvidenceSurfaceConfig } from '@build-once-spa/governance';

/** Shared UI globs whose edits transitively impact all rendered consumer surfaces. */
export const SHARED_UI_SURFACE_GLOBS: readonly string[] = [
  'packages/ui-tokens/src/**',
  'packages/ui-kit/src/**',
  'packages/ui-chrome/src/**',
  'packages/app-kit/src/**',
];

/** Named UI surfaces tracked for transitive impact and RFC-005 visual proof in CI. */
export const VISUAL_EVIDENCE_SURFACES: readonly VisualEvidenceSurfaceConfig[] = [
  {
    id: 'player',
    label: 'Player',
    route: '/player',
    globs: [
      'packages/ui-player/src/**',
      'packages/ui-player-chrome/src/**',
      'packages/playback-*/src/**',
      'packages/subtitle-ass/src/**',
      'apps/workbench/src/routes/player/**',
      'apps/workbench/src/features/player/**',
    ],
    packages: ['@openwebclient/ui-player', '@openwebclient/ui-player-chrome'],
  },
  {
    id: 'settings',
    label: 'Settings',
    route: '/settings',
    globs: ['apps/workbench/src/routes/settings/**', 'packages/ui-chrome/src/chrome/**'],
    packages: ['@openwebclient/ui-chrome'],
  },
  {
    id: 'account',
    label: 'Account',
    route: '/profiles',
    globs: [
      'packages/ui-account/src/**',
      'apps/workbench/src/routes/profiles/**',
      'apps/workbench/src/routes/onboarding/**',
    ],
    packages: ['@openwebclient/ui-account'],
  },
  {
    id: 'catalog',
    label: 'Catalog',
    route: '/browse',
    globs: [
      'packages/ui-catalog/src/**',
      'packages/ui-recycler/src/**',
      'packages/ui-reader/src/**',
      'apps/workbench/src/routes/browse/**',
      'apps/workbench/src/routes/details/**',
      'apps/workbench/src/routes/home/**',
      'apps/workbench/src/routes/library/**',
      'apps/workbench/src/routes/search/**',
      'apps/workbench/src/features/catalog/**',
    ],
    packages: ['@openwebclient/ui-catalog'],
  },
  {
    id: 'workbench',
    label: 'Workbench',
    route: '/',
    globs: ['apps/workbench/src/**'],
  },
];
