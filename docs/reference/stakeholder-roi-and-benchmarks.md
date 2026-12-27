<div align="center">

# Reference — Stakeholder ROI, Smart TV Benchmarks & Platform Matrix

**6-role evaluation matrix, Before-vs-After cost-benefit assumptions, `bench:tv` gzipped footprints, 14 supported device targets, and `build-once-spa-platform` delegation.**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../../README.md)
[![Reference Home](https://img.shields.io/badge/Diataxis-Reference-6366f1.svg)](./README.md)
[![TV Core+Platform: 48.43 KB Gzip](https://img.shields.io/badge/Smart%20TV%20Core%2BPlatform-48.43%20KB%20Gzip-10b981.svg)](#3-smart-tv-performance--zero-leak-benchmarks-npm-run-benchtv)

**Jump to:** &nbsp; [**← Root README**](../../README.md) &nbsp;·&nbsp; [**1. 6-Role Matrix →**](#1-6-role-stakeholder-evaluation-matrix) &nbsp;·&nbsp; [**2. Before vs. After ROI →**](#2-quantitative--qualitative-before-vs-after-cost-benefit-analysis) &nbsp;·&nbsp; [**3. Smart TV Benchmarks →**](#3-smart-tv-performance--zero-leak-benchmarks-npm-run-benchtv) &nbsp;·&nbsp; [**4. Targets & Delegation →**](#4-supported-platforms--strict-delegation-to-build-once-spa-platform)

</div>

---

## 1. 6-Role Stakeholder Evaluation Matrix

Different people evaluate a client platform through different lenses—a designer checks motion and breakpoints, a staff engineer checks TV memory leaks, a founder checks time-to-living-room, and a researcher checks formal invariants. In the live Workbench Home Overview, complete the 1-click dismissible **3-step Interactive Guided Walkthrough** (*Try the Cinema Player* → *Inspect Layout* → *Switch Role Perspective*) and switch across all **6 stakeholder tabs** in one calm panel:

| Perspective | Primary Evaluation Question | Concrete Architecture Proof in `openwebclient/` | Live Verification Entry Point |
| :--- | :--- | :--- | :--- |
| **Product Designer** | *Can one design system feel cinema-grade on Desktop, Mobile, and 10ft Smart TV without broken breakpoints or motion hazards?* | 5 Shadow-DOM-piercing `--sbc-*` theme presets, RFC-005 Display Matrix (`top-bar`, `bottom-bar`, `top-bar-drawer`, `64px` TV rail), `<sbc-layout-inspector>` with 7 real `DeviceContext` chips + numeric `W×H` + `⇄ Rotate` + `0→1` scrub, and `canPlayAmbientPreview` automatically blocking video previews on `prefers-reduced-motion`, `saveData`, and low-RAM TVs. | Open Workbench → click **Inspect Layout** (or press `Shift+D`) → click **Run 0→1 Sweep** (`0` box leaks). |
| **Staff Engineer** | *Will this survive maximum-strict TS, plain JS consumers, low-RAM Smart TV WebViews, and multi-hour soak sessions?* | Authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps), zero React/Vue runtime, `48.43 KB` gzip `core + platform` (`<= 55 KB`), `<= 14` mounted DOM nodes on 10,000-item virtual rails, deterministic `BaseElement.disconnectedCallback()` + `teardownAmbientVideo()` (`pause` → remove `src` → `load()` → remove node), `0` `any`/`@ts-ignore`, and ES2017 `./legacy` exports. | Run `npm run bench:tv && npm run test:coverage:gate && npm run rfc:score`. |
| **EM / PM** | *How fast do features ship across 14 platforms, and how do we contain regressions without 14-day TV store re-submissions?* | One codebase across Browser, Smart TV, and Console targets; Server-Driven UI (`<sbc-sdui-page>`) + live remote component kill-switches (`setComponentFeatureFlags`); shareable `?layout=&layoutW=&layoutH=` repro links; ephemeral per-PR HTTPS preview URLs (`build-once-spa`). | Switch presets in `<sbc-layout-inspector>` and copy the synced `?layout=` URL query. |
| **CTO** | *What is the multi-year CapEx/OpEx leverage, vendor lock-in exposure, and governance posture?* | MIT-licensed W3C Custom Elements eliminate framework rewrite cycles; `MediaBackendContract` DI swaps Jellyfin, commercial OTT, or proprietary backends with `0` UI rewrites; OIDC federated npm publishing + RFC `v2.49` (`98` rules: `43` static mechanical / `55` semantic) CI compliance gates enforce org-wide standards automatically. | Run `npm run publish:plan` (`14/14` valid packages) & review [`build-once-spa.config.ts`](../../build-once-spa.config.ts). |
| **Founder / CEO** | *Can one lean team launch Web, Mobile, Smart TV, and Console together without paying SDK taxes or 12-month TV delays?* | Single MIT codebase ships simultaneously across 14 OEM targets (`$0` proprietary SDK fees, `$252k–$396k/yr` avoided multi-OEM duplication); `< 60s` remote SDUI/kill-switch hotfixes protect retention; Sigstore npm provenance and automated CI gates de-risk enterprise due diligence. | Open the live Workbench Guided Walkthrough → test Cinema Player, Mobile/TV layout, and Role tabs in `< 30s`. |
| **Academic / CS Researcher** | *Are the layout, virtualization, dependency-graph, and specification invariants formally bounded and reproducibly testable?* | Pure layout lattice function `f(DeviceContext, ContainerDimensions, Override) -> ResolvedDisplayLayout`; `O(1)` virtualized DOM bound (`<= 14` nodes @ `n = 10,000`); acyclic 14-package DAG (`npm run graph:impact`); deterministic 50-cycle soak proofs (`0` leaked `ObjectURL`s/decoders); `98` executable AST/semantic RFC `v2.49` rules verified in CI. | Run `npm run graph:impact -- packages/ui-kit/src/layout/displayMatrix.ts` & `npm run rfc:score`. |

---

## 2. Quantitative & Qualitative Before-vs-After Cost-Benefit Analysis

*Baseline assumptions: 6-engineer client team across Web + 2 Smart TV/Console tracks, 24 releases/year, blended engineering cost `$150/eng-hr` (`~$300k/yr` fully loaded per engineer), 10,000-title catalog, 512–1024 MB Smart TV WebView memory ceiling.*

| Dimension | Status Quo (Separate React/Vue Web + Forked TV Apps) | OpenClient (`@openwebclient/*` Zero-Framework Architecture) | Conservative Quantified Delta |
| :--- | :--- | :--- | :--- |
| **Multi-Platform Feature Duplication** | 2–3× re-implementation of rails, player HUD, auth, and LRUD across Web, Tizen, webOS, and Consoles (`~260–340 eng-hrs/mo`) | Single Custom Elements + `DeviceContext` + RFC-005 Display Matrix (`~100–130 eng-hrs/mo`) | **Saves `140–220 eng-hrs/mo` (`$252k–$396k/yr`)** |
| **Responsive & TV QA Triage** | Manual device-lab repros + CSS breakpoint whack-a-mole (`~40–60 eng-hrs/mo`) | Live `<sbc-layout-inspector>` presets, 11-step `0→1` box-leak sweep & shareable `?layoutW=&layoutH=` URLs (`~10–15 eng-hrs/mo`) | **Saves `30–45 eng-hrs/mo` (`$54k–$81k/yr`)** |
| **Runtime Footprint & TV Stability** | `140–220 KB` gzip framework + router + UI shell; unbounded DOM lists & leaked preview `<video>` decoders OOM low-RAM TVs | `48.43 KB` gzip `core + platform` (`217.39 KB` full suite), `<= 14` DOM nodes @ `n = 10,000`, `0` leaked decoders/ObjectURLs | **`65–78%` lower core runtime gzip; `0` OOM leaks in 50-cycle CI soak** |
| **Emergency TV Incident Mitigation** | `7–14 days` OEM store review for hotfixes | `< 60 seconds` via SDUI layout updates & remote `BaseElement` kill-switches | **`> 99%` MTTR reduction on UI/rail regressions** |
| **Backend Migration / Multi-Tenant Cost** | UI components coupled to vendor REST payloads (`6–12 eng-months` to switch) | Injected `MediaBackendContract` (OTT, Jellyfin, InMemory) | **`0` UI rewrites on backend swap** |

> **Where NOT to adopt OpenClient:** If you are building a single-platform internal admin CRUD app solely on modern desktop Chrome with a React-only team and zero Smart TV, Console, or media-playback requirements, a standard React component kit avoids Web Component Shadow-DOM ergonomics trade-offs and will ship faster on day 1.

---

## 3. Smart TV Performance & Zero-Leak Benchmarks (`npm run bench:tv`)

Measured directly from compiled `packages/*/dist/` ES modules via `zlib.gzipSync` (level 9, unminified) and enforced in CI by `scripts/benchmark-tv-budgets.ts` + `packages/media-core/src/__tests__/tvBenchmarksAndJassub.test.ts`:

| Domain / Gate | Measured (`packages/*/dist/`) | CI Budget / Cap | Status |
| :--- | :--- | :--- | :--- |
| **`@openwebclient/core`** *(49 files — EventBus, Store, Router, I18n, Consent, Bandits, SDUI, SW/SSR)* | **29.77 KB gzip** *(114.68 KB raw)* | `<= 30 KB` | Pass |
| **`@openwebclient/platform`** *(69 files — 14 TV/Console profiles, SpatialNav, Input, Wake Lock, Lifecycle)* | **18.66 KB gzip** *(96.20 KB raw)* | `<= 25 KB` | Pass |
| **`core + platform`** *(combined runtime foundation)* | **48.43 KB gzip** | `<= 55 KB` | Pass |
| **`backend-*`** *(32 files — Contract, OTT, Jellyfin REST + `/socket`, InMemory)* | **24.69 KB gzip** *(109.17 KB raw)* | Tracked | Pass |
| **`media-*`** *(81 files — Shaka/MSE, Multi-CDN/ABR, Prefetch, FairPlay, VAST/VMAP/IMA/OMID, BIF, JASSUB, CBZ/EPUB/PDF)* | **42.99 KB gzip** *(178.68 KB raw)* | Tracked | Pass |
| **`ui-*` + `all`** *(134 files — all 72 zero-framework `sbc-*` Web Components + Display Matrix + Layout Inspector)* | **102.97 KB gzip** *(457.55 KB raw)* | Tracked | Pass |
| **Full Library** *(all 363 files across 14 packages, 0 React / 0 Vue)* | **217.39 KB gzip** *(956.27 KB raw)* | `<= 230 KB` | Pass |
| **10,000-Item Recycler Window (`computeVirtualWindow`)** | **`<= 14` DOM nodes** across 50 scroll hops | `<= 14 nodes` | Pass |
| **BIF Scrubbing & `JASSUB` Worker Teardown (50 Cycles)** | **`0` leaked ObjectURLs / `1` worker dispose on disconnect** | `0` leaks | Pass |

---

## 4. Supported Platforms & Strict Delegation to `build-once-spa-platform`

### Supported Platforms & Browsers (`packages/platform/`)

| Device Class | Targets (`packages/platform/src/supportedDevices/`) | Input Modes | Packaging / Hosting |
| :--- | :--- | :--- | :--- |
| **Desktop & Mobile Browsers** | `desktop-web` (Chrome, Firefox, Safari, Edge), `mobile-web` (iOS Safari, Android Chrome) | Pointer, Touch, Keyboard | Hosted HTTPS SPA (root or subpath `/previews/pr-*`) |
| **Smart TVs & Operator STBs** | `tizen` (Samsung), `webos` (LG), `vidaa` (Hisense), `vizio`, `sky`, `titanos`, `firebolt` (Comcast/RDK), `vewd`, `fetchtv`, `claro` | TV Remote LRUD, Spatial DOM Focus, Media Keys, OEM Hooks/TTS | Hosted HTTPS or Packaged `file://` hash routing |
| **Game Consoles** | `playstation`, `xbox` | W3C Gamepad API, Spatial DOM Focus | Hosted HTTPS or Console WebView |

### Strict Delegation to `build-once-spa-platform`

Only browser runtime packages (`@build-once-spa/runtime-base-path`, `shaka-player`) ship in `dependencies`; all bundler, CI verification, and publishing tools stay strictly in `devDependencies` (with `"sideEffects": false` and `./legacy` ES2017 exports):

| Platform Requirement | Consumed Package / Workflow | Dependency Scope | Integration Point |
| :--- | :--- | :--- | :--- |
| Runtime base-path, subpath stripping, asset URLs & packaged `file://` TV fallback | `@build-once-spa/runtime-base-path` | `dependencies` *(runtime)* | `packages/core/src/router/createClientRouter.ts`, `packages/platform/src/deviceContext.ts`, `packages/ui-kit/src/primitives/SbcAppVersion.ts` |
| Synchronous `<head>` bootstrap & `<base href>` injection | `@build-once-spa/vite` | `devDependencies` *(build)* | `scripts/build-workbench.mjs` |
| `version.json` stamping, split-cache deploy plans, live HTTP + Chromium smoke checks, PR quality gate | `@build-once-spa/deploy-cli` | `devDependencies` *(CI/test)* | `scripts/build-workbench.mjs`, `package.json`, `tests/components.test.ts` |
| Topological npm package publishing, `.npmrc` rendering & injectable registry checks | `@build-once-spa/npm-publisher` | `devDependencies` *(publish)* | `package.json`, `.github/workflows/publish-packages.yml` |
| Ephemeral per-PR HTTPS previews, immutable releases & component package publishing | `build-once-spa/Build-Once-SPA-Platform/.github/workflows/{spa-preview-release,npm-publish}.yml@main` | `CI workflow_call` | `.github/workflows/preview-release.yml`, `.github/workflows/publish-packages.yml` |

---

## Where to Go Next

- **Status:** You have the full stakeholder evaluation matrix, Before-vs-After ROI model, Smart TV gzip benchmarks, and 14-target platform matrix.
- **Next Logical Steps:** [**← Root README**](../../README.md) &nbsp;·&nbsp; [**📦 Backend & Media Stack →**](./backend-and-media-stack.md) &nbsp;·&nbsp; [**🎬 Visual Demo (`DEMO.md`) →**](../../DEMO.md)
