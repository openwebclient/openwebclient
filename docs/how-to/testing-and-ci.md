<div align="center">

# Testing & CI Guide

**`shared-browser-client-components` — Unit/contract suites, headless Chromium Workbench smoke checks, ES2017 legacy builds & RFC-001 gates**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../../README.md)
[![Tests: 221 Passing](https://img.shields.io/badge/Tests-221%2F221%20Passing-22c55e.svg)](#verification-commands)
[![Coverage Gate](https://img.shields.io/badge/Coverage-95.5%25%20L%20%7C%2075.8%25%20B%20%7C%2090.7%25%20F-10b981.svg)](#verification-commands)
[![RFC-001 Audit](https://img.shields.io/badge/RFC--001-AST%20Lint%20%2B%20Audit-6366f1.svg)](#verification-commands)

[<kbd>&nbsp;README&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Architecture&nbsp;</kbd>](../explanation/architecture.md) [<kbd>&nbsp;Directory Structure&nbsp;</kbd>](../reference/directory-structure.md) [<kbd>&nbsp;Contributing&nbsp;</kbd>](../../CONTRIBUTING.md)

</div>

> [!TIP]
> All unit and contract suites run natively on Node.js `>= 22.18.0` via `node:test` with zero Jest/Vitest overhead.

## Verification Commands

| Command | Purpose |
| :--- | :--- |
| `npm run typecheck` | Strict TypeScript validation for both library (`tsconfig.json`) and Workbench (`tsconfig.workbench.json`) |
| `npm run lint` | Runs the TypeScript AST RFC-001 architectural linter (`0 any`, `0 @ts-*`, selector-only store reads) |
| `npm run build:lib` | Emits browser-ready ESM and `.d.ts` declarations into `dist-lib/` |
| `npm run build:legacy` | Compiles ES2017 legacy target (`tsconfig.legacy.json`) for Chromium 53–70 Smart TV WebViews |
| `npm run build` | Builds `dist-lib/`, compiles Workbench, bundles with `@build-once-spa/vite`, and stamps `dist/version.json` |
| `npm run publish:plan` | Prepares all 14 `@openwebclient/*` packages and topologically plans publishing via `@build-once-spa/npm-publisher` |
| `npm run bench:tv` | Measures gzipped `dist-lib/` footprint per domain & enforces Smart TV budgets (`<= 55 KB` core+platform, `<= 165 KB` full library) |
| `npm run quality:check` | Enforces `.github/PULL_REQUEST_TEMPLATE.md` contract via `@build-once-spa/deploy-cli` |
| `npm test` | Rebuilds `dist-lib/` and executes all 221 `node:test` suites (unit, contract, TV budget/zero-leak, CBZ/EPUB/PDF decoders, Shadow-DOM WCAG, Jellyfin/OTT parity, and Chromium smoke) |
| `npm run test:coverage:gate` | Enforces RFC-001 §10.4 coverage safety floors (`lines >= 80%`, `branches >= 75%`, `functions >= 80%`) across `dist-lib/**` |
| `npm run build:ci` | CI-only build-once step: legacy compile + Workbench bundle reusing `dist-lib/` & `packages/*/dist` emitted by `typecheck` |
| `npm run test:run` / `npm run test:coverage:gate:run` | Run-only tests / coverage gate against existing build artifacts (no rebuild) |
| `npm run bench:tv:run` / `npm run publish:plan:run` | Run-only Smart TV budget / publish-plan checks against existing build artifacts (no rebuild) |
| `npm run verify:ci` | One-command local reproduction of the build-once merge-gate sequence (includes `quality:check`) |
| `npm run dev:edge` | Runs the local CloudFront + S3 edge simulator from `build-once-spa-platform` against `dist/` |

---


## Remaining Workflow Audit (#100)

After #99/#101 optimized the merge gate, the remaining workflows were audited for duplicate build/typecheck cycles:

| Workflow | Finding | Action |
| :--- | :--- | :--- |
| `publish-packages.yml` | `typecheck` emits packages + `dist-lib` once; `build:legacy:run` emits legacy once; publish plan/tarballs reuse outputs. No duplicate `build:packages`. | Verified no change needed. |
| `preview-release.yml` (dormant unless AWS S3/CloudFront vars set) | `test_command: npm test` emits `packages/*/dist` + `dist-lib`, then `build_command: npm run build` re-ran `build:lib` (duplicate `build:packages` + root `tsc`). | Switched `build_command` to `npm run build:workbench:run` (Workbench `tsc` + bundle using existing emit). |
| `firebase-hosting.yml` | One `npm run build` per deploy job (packages + root emit + Workbench bundle); no duplicate cycle. | Verified no change needed. |
| `pages.yml` | One `npm run build` per deploy job; no duplicate cycle. | Verified no change needed. |
| `rfc-compliance.yml`, `ticket-sync.yml` | No build/typecheck commands. | Verified no change needed. |
| Local convenience scripts | `build`, `build:legacy`, `test`, `test:coverage:gate`, `bench:tv`, `publish:plan` remain self-building; `:run` and `build:ci` variants are additive. | Deferred: project references/incremental `tsc -b` and parallel package builds (cold CI has no `.tsbuildinfo`; emit/published-package parity and stale-cache risk; dedupe already delivered majority of gains in #99). |

**Rollback:** revert `preview-release.yml` `build_command` to `npm run build` and remove the additive `build:workbench:run` script.

**Evidence:** baseline openwebclient runs on `0746ee9` (pre-#101): merge gate `51864371070` (4m16s, 112 `tsc`, 7 workspace build cycles); remaining workflow samples on that SHA / `556e395`: publish `51879166533` (typecheck emits once + legacy once), firebase `51879166922` (build once), preview `51879166841` (skipped/dormant). After change: preview dormant path removes one `build:packages` + root `tsc`; no active workflow gains were left unclaimed.

## Test Pyramid

### 1. Domain Unit Suites (`src/**/__tests__/*.test.ts`)
- **Core (`packages/core/src/__tests__/`):** EventBus, reactive signals/store, selectors, 7-locale i18n + RTL, QR SVG generator, error manager, plugin registry.
- **Platform (`packages/platform/src/__tests__/`):** All 14 `DeviceContext` capability profiles, TV remote/gamepad `InputManager`, DOM spatial navigation, modal focus traps.
- **Backend (`packages/backend-*/src/__tests__/`):** Contract conformance across `streamingOtt`, `jellyfin`, and `inMemory` adapters.
- **Media & P0 Production Suites (`packages/media-*/src/__tests__/`):**
  - Shaka DASH/HLS/DRM configuration, MSE gap recovery, EME/HDCP errors, binary BIF parsing, WebVTT/SRT/ASS XSS sanitization, audio/SyncPlay/download/cast controllers.
  - `p0ProductionGaps.test.ts`: single-flight 401 refresh + retry/backoff + `Retry-After`, online/offline `NetworkMonitor`, batched QoE beacon flushing + `sendBeacon` unload, VAST XML parser, SSAI bidirectional timeline + mid-roll seek-lock, PAL nonce DI, concurrent-stream lease keep-alive + `409` eviction, BIF JPEG `ObjectURL` scrubbing + leak revocation, `SbcEndSlate`, and `SbcLiveCountdown`.
  - `tvBenchmarksAndJassub.test.ts`: Smart TV gzipped bundle-size budgets (`core` 29.77 KB `<= 30 KB`, `platform` 18.66 KB `<= 25 KB`, `core+platform` 48.43 KB `<= 55 KB`, full library 217.39 KB `<= 230 KB`), 10,000-item virtual window `<= 14` DOM cap, 50-cycle `0` leaked BIF ObjectURLs, and lazy `createLazyJassubBridge` + `SbcVideoPlayer` disconnect teardown.
  - `bookDecodersAndShadowA11y.test.ts`: Binary `.cbz` / `.epub` / `.pdf` decoding (`parseZipArchive`, ZIP-slip rejection, natural numeric page sort, OPF spine parsing, `%PDF-` text extraction, DI `epubjsAdapter`/`pdfjsAdapter`, `SbcBookReader.loadArchive()` ObjectURL teardown) and recursive Shadow-DOM `runA11yAudit()`.
- **Components (`packages/ui-*/src/__tests__/`):** Custom Element registries, rendering, events, and virtualized recycler bounds.

### 2. Integration & Live Browser Smoke Suite (`tests/*.test.ts`)
- Enforces zero-React / zero-Vue invariants, 60 registered Web Components, 14 publishable `@openwebclient/*` packages, 14 device targets, and `build-once-spa-platform` delegation.
- Spins up the local CloudFront + S3 edge simulator, serves the built Workbench under a gated subpath preview (`/previews/pr-142/`), and verifies HTTP headers, deep-link fallback, `version.json`, and headless Chromium DOM rendering.
- **4-Tier UI Verification Gate (`scripts/fourTierUiGate.ts`, `@build-once-spa/governance/ui-gate`):** Wired into `verifyLiveBrowser.ts`, `verify-live-origin.ts`, and `tests/components.e2e.test.ts` to assert:
  - **Tier 1 (Happy Path):** `/` (`sbc-side-nav`), `/browse`, and `/player/feature-001` route hydration.
  - **Tier 2 (Boundary Invariants):** `320px` zero-overflow check plus CDP `Emulation.setEmulatedMedia` (`prefers-reduced-motion: reduce`, `forced-colors: active`) via `buildMediaEmulationParams`.
  - **Tier 3 (Cross-Feature Matrix):** `tv-720p -> inspector` and `dark -> light` Shadow DOM state transitions.
  - **Tier 4 (Real CDP Drag & Light/Dark Shadow DOM WCAG Contrast):** Pointer drag across `<sbc-layout-inspector>` scale slider via `buildCdpPointerDragSequence` and `assertLightDarkShadowContrast` (`>= 4.5:1`) with Markdown report output (`formatFourTierUiGateMarkdown`).

---

## CI/CD & Quality Gates

- **Reusable GitHub Actions Workflow:** `.github/workflows/preview-release.yml` delegates PR preview hosting, live verification, and release promotion directly to `build-once-spa/Build-Once-SPA-Platform/.github/workflows/spa-preview-release.yml@main`.
- **PR & `main` Merge Gate:** `.github/workflows/pr-merge-gate.yml` + `.github/rulesets/main-branch-protection.json` + `.github/CODEOWNERS` reject PRs and merges to `main` if strict TS, RFC-001 §7.5 AST lint, `test:coverage:gate` (`80/75/80`), `publish:plan`, or PR template quality sections fail.
- **RFC-001 `v2.49` Static & Structural Audit (`98` rules: `43` static / `55` semantic):** Enforces `<= 150 LOC` soft / `<= 250 LOC` hard per non-test source file, `<= 1` exported class/file, barrel `index.ts` in every source directory, zero `: any` / `@ts-*` escape hatches, 1:1 behavioral `__tests__/<module>.test.ts` mirroring (`#358`), Node `"imports"` `#...` + max relative depth 1 (`#359`), composition-root defaults (`#152`), living package docs sync (`#150`), selector-only store reads, and zero `navigator.userAgent` leaks outside `packages/platform/`.

---

## Merge-Gate Build-Once Contract

`.github/workflows/pr-merge-gate.yml` keeps the single required `merge-gate / typecheck-lint-test-and-pr-gate` check and compiles each TypeScript project **once per job**, then reuses those fresh artifacts in later steps:

| Merge-gate step | Command | What it does / consumes |
| :--- | :--- | :--- |
| Typecheck + compile | `npm run typecheck` | Runs `build:packages` (14 workspace `tsc` emits -> `packages/*/dist`), compiles `src/` -> `dist-lib/` (`tsc`), then strict-checks Workbench and tests with `--noEmit`. The duplicate `typecheck --workspaces` pass is removed because each package's emitting `tsc` already performs its strict check. |
| Lint | `npm run lint` | RFC-001 AST lint (`0 any`, `0 @ts-*`, selector-only reads). |
| Build + legacy | `npm run build:ci` | Runs `build:legacy:run` (`tsc -p tsconfig.legacy.json` -> `dist-legacy/`) and `build:workbench:bundle` (rolldown bundle + `version.json` -> `dist/`). It does not rebuild packages or `dist-lib/`. |
| Tests + coverage gate | `npm run test:run && npm run test:coverage:gate:run` | Reuses `dist-lib/` and `packages/*/dist`; executes the full `node:test` suite and enforces the `80/75/80` coverage floors. |
| Bench + publish plan | `npm run bench:tv:run && npm run publish:plan:run` | Reuses `dist-lib/` and `packages/*/dist`; enforces Smart TV gzip budgets and the 14/14 topological publish plan. |
| Quality + PR gate | reusable workflow defaults | Unchanged, fail-closed: `check-quality` + `check-pr` run after the commands above. |

**Fail-closed & staleness:** Every job starts from a clean checkout + `npm ci`; artifacts are gitignored outputs generated in that same job/commit (no cross-commit/PR cache, no `.tsbuildinfo` reuse). The reusable workflow runs steps serially in dependency order, so a failed typecheck, lint, or build stops before tests and extra gates. Local convenience scripts (`npm run typecheck`, `build`, `build:legacy`, `test`, `test:coverage:gate`, `bench:tv`, `publish:plan`) remain standalone and self-building. `npm run verify:ci` reproduces the full merge-gate sequence locally in one build-once pass.

### Measured Before/After (local runner: macOS, Node v24.2.0, npm 11.3.0, clean artifacts)

| Gate step | Before (`0746ee9`) | After (build-once) | Delta |
| :--- | ---: | ---: | ---: |
| `typecheck` | 20.05s | 12.38s | -38% |
| `lint` | 1.04s | 0.91s | -13% |
| `build` + `build:legacy` / `build:ci` | 21.07s | 0.92s | -96% |
| `test` + `test:coverage:gate` / `test:run` + `test:coverage:gate:run` | 52.86s | 33.41s | -37% |
| `bench:tv` + `publish:plan` / run-only variants | 20.26s | 0.64s | -97% |
| **Total** | **115.28s** | **48.26s** | **-58%** |

- **CI baseline (run 51864371070 / job 160346545953, commit `0746ee9`):** **4m16s (256s)**, 112 `tsc` invocations, 7 workspace build cycles (98 workspace builds), 14 duplicate workspace typechecks.
- **After script graph:** **18 `tsc` invocations** (14 package builds + root library + Workbench `--noEmit` + test `--noEmit` + legacy), **1 workspace build cycle** (14 workspace builds), **0** redundant workspace typechecks. `npm run verify:ci` from clean artifacts passed (359/359 tests, coverage `92.57% L / 77.53% B / 85.19% F`, 14/14 publish plan, 0 TV budget violations) in **50.86s**. Exact-SHA CI wall time is recorded on the PR merge-gate run.

**Deferred options (evaluated, not adopted here):** TypeScript project references/composite `tsc -b` and bounded parallel package builds were not added because cold CI runs have no `.tsbuildinfo` cache, composite changes emit/declaration layout across 14 packages, and stale-cache handling would need lockfile + tsconfig + source hash isolation. Deduplication alone exceeds the 30–40% target with zero compiler-semantics risk; either can be revisited as a follow-up with cache-key and published-package parity tests.

**Rollback path:** Revert `.github/workflows/pr-merge-gate.yml` to the previous convenience commands (`build`, `build:legacy`, `npm test`, `test:coverage:gate`, `bench:tv`, `publish:plan`) and restore the `npm run typecheck --workspaces --if-present` segment in `package.json`. The `:run` / `build:ci` / `verify:ci` scripts are additive. No cache or incremental state needs purging; artifacts are rebuilt on every run.

---

## Where to Go Next

- **Status:** You have the full verification commands, test pyramid, and `v2.49` build-once merge-gate contract.
- **Next Logical Steps:** [**← How-To Guides**](./README.md) &nbsp;·&nbsp; [**🤝 Contributing Guide →**](../../CONTRIBUTING.md) &nbsp;·&nbsp; [**📚 Docs Hub →**](../README.md)
