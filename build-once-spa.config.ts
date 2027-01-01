import { defineGovernanceConfig } from '@build-once-spa/governance';
import { SHARED_UI_SURFACE_GLOBS, VISUAL_EVIDENCE_SURFACES } from './scripts/visualSurfaces.ts';

export default defineGovernanceConfig({
  presets: ['rfc-001', 'spa-app'],
  lint: {
    noFrameworks: true,
    emptyDirs: { enabled: true },
    siblingPaths: { enabled: true },
    strictHygiene: { mode: 'enforce' },
    invariants: {
      noSynonymAliases: 'error',
      workspaceDepAndDirHygiene: 'error',
      exhaustiveTypedRegistries: 'error',
      noReflectAnyEscape: 'warn',
    },
    functions: {
      mode: 'enforce',
      strictness: 1.0,
      newFilesStrictness: 1.0,
    },
    boundaryDirs: {
      selectors: ['selectors', 'store', 'state'],
    },
    structure: {
      mode: 'enforce',
      sourceRoots: ['packages', 'scripts', 'apps/workbench/src'],
      spaSrcTopology: {
        mode: 'enforce',
        roots: ['apps/workbench/src'],
      },
      granularImports: {
        mode: 'error',
        scope: 'all',
        checkNoWildcardReexport: true,
        checkNoLocalWildcardReexport: true,
        checkPreferSubpath: false,
        checkNoNamespaceImport: false,
        checkStrictTypeOnlyImports: false,
        checkNoSelfBarrelImport: false,
      },
    },
    allowedCastFiles: [
      'registry.ts',
      'httpClient.ts',
      'createReactiveStore.ts',
      'pwaManager.ts',
      'seoMetadataManager.ts',
      'createDrmController.ts',
      'automationBridge.ts',
      'lgSystemUiBridge.ts',
      'oemNetworkListener.ts',
      'ttsEngine.ts',
      'getScreenSize.ts',
      'deviceAPI.ts',
      'exitAppCallback.ts',
      'vizio/index.ts',
      'domUtils.ts',
      'loadMediaController.ts',
    ],
  },
  coverage: {
    minLines: 80,
    minBranches: 75,
    minFuncs: 80,
    includes: ['packages/*/dist/**', 'apps/workbench/src/**'],
    excludes: ['**/__tests__/**', '**/__fixtures__/**'],
  },
  rfcScore: {
    rfcRepo: 'bbcawodu/engineering-rfcs',
    rfcRef: 'v2.86',
    baseRef: 'origin/main',
    failUnder: 85,
    warnUnder: 95,
  },
  changesetPolicy: {
    requiredTemplateSections: [
      'PR Checklist',
      'Linked Issue / Ticket',
      'Overview',
      'Description',
      'Reviewer Roles',
      'Testing Instructions',
      'Before & After Visual Evidence',
      'Operational Readiness Checklist',
    ],
    requiredPrBodySections: [
      'Linked Issue / Ticket',
      'Overview',
      'Description',
      'Testing Instructions',
      'Operational Readiness Checklist',
    ],
    requiredBodySectionsMode: 'error',
    conventionalTitle: {
      enabled: true,
      requireScope: false,
    },
    operationalChecklist: {
      enabled: true,
      mode: 'error',
    },
    previewTesting: {
      enabled: true,
    },
    visualEvidence: {
      enabled: true,
      mode: 'error',
      sharedUiGlobs: SHARED_UI_SURFACE_GLOBS,
      surfaces: VISUAL_EVIDENCE_SURFACES,
    },
    publishSafety: {
      enabled: true,
    },
    ticketPolicy: {
      required: true,
    },
  },
  aiContext: {
    sourceDir: '.ai',
    coreFile: 'core.md',
    modulesDir: 'modules',
    targets: [
      { kind: 'agents-md', path: 'AGENTS.md' },
      { kind: 'claude-md', path: 'CLAUDE.md' },
      { kind: 'gemini-md', path: 'GEMINI.md' },
    ],
    budgets: {
      alwaysLoadedBytes: 16384,
    },
    rfc: {
      ref: 'v2.86',
    },
  },
});
