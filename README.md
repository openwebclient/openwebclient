<div align="center">

# Shared Browser Client Components (`openwebclient`)

**Part of the OpenClient Media Ecosystem — Zero-framework Web Components authored in maximum-strict TypeScript (consumable by both plain JS and strict TS apps), DI Backend Contract (`MediaBackendContract`), 14-target `DeviceContext` & production MSE/EME/Ad/QoE media pipeline**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero React / Vue](https://img.shields.io/badge/Frameworks-0%20React%20%7C%200%20Vue-22c55e.svg)](#problems-solved)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![RFC v2.49: 98 Rules](https://img.shields.io/badge/RFC%20v2.49-98%20Rules-0ea5e9.svg)](https://github.com/bbcawodu/engineering-rfcs)
[![Web Components: 72](https://img.shields.io/badge/Web%20Components-72%20sbc--*-0ea5e9.svg)](#14-openwebclient-workspace-packages--72-components)
[![Packages: 14](https://img.shields.io/badge/Packages-14%20%40openwebclient%2F*-6366f1.svg)](#14-openwebclient-workspace-packages--72-components)
[![Coverage Gate](https://img.shields.io/badge/Coverage-94.0%25%20L%20%7C%2078.4%25%20B%20%7C%2087.4%25%20F-10b981.svg)](./docs/how-to/testing-and-ci.md)
[![TV Core+Platform: 48.43 KB Gzip](https://img.shields.io/badge/Smart%20TV%20Core%2BPlatform-48.43%20KB%20Gzip-10b981.svg)](#smart-tv-performance--zero-leak-highlights-npm-run-benchtv)

**Jump to:** &nbsp; [**🚀 Live Workbench ↗**](https://openwebclient-workbench.web.app/) &nbsp;·&nbsp; [**📚 Docs Hub →**](./docs/README.md) &nbsp;·&nbsp; [**🤖 AI Playbook →**](./docs/how-to/ai-assisted-development.md) &nbsp;·&nbsp; [**📺 Install on LG / Samsung TV →**](./docs/how-to/device-installation-guide.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🎬 Visual Demo →**](./DEMO.md) &nbsp;·&nbsp; [**🏗️ Architecture →**](./docs/explanation/architecture.md) &nbsp;·&nbsp; [**🗺️ Directory Map →**](./docs/reference/directory-structure.md) &nbsp;·&nbsp; [**✅ Testing & CI →**](./docs/how-to/testing-and-ci.md) &nbsp;·&nbsp; [**🌐 Localization →**](./docs/how-to/localization.md) &nbsp;·&nbsp; [**🤝 Contributing →**](./CONTRIBUTING.md)

</div>

> [!TIP]
> **Everyday Intuition First:** Think of OpenClient like **universal LEGO bricks built directly into every web browser and Smart TV**—no giant framework engine required. Authored in maximum-strict TypeScript inside `openwebclient/` and published as **`shared-browser-client-components`** (`^0.1.21`) plus 14 granular `@openwebclient/*` npm packages under the MIT license. Try the **[live Workbench on GCP Firebase Hosting Spark ($0/mo)](https://openwebclient-workbench.web.app/)** (featuring a 1-click dismissible **3-step Interactive Guided Walkthrough**) or see **[`DEMO.md`](./DEMO.md)** for verified screenshots.
>
> **Plain-Language Key Terms:** **Custom Elements (`sbc-*`)** = native browser HTML tags with built-in style isolation (Shadow DOM) and zero React/Vue runtime · **DI Backend Contract (`MediaBackendContract`)** = Dependency Injection interface letting you plug in Jellyfin, commercial OTT, or in-memory backends without editing UI code · **LRUD** = Left/Right/Up/Down TV remote directional navigation · **SDUI** = Server-Driven UI layouts controlled remotely without waiting for app store reviews · **Zero-Platform-Awareness** = components read capability flags instead of checking `navigator.userAgent` · **MSE / EME / QoE** = adaptive HLS/DASH video, DRM playback, and Quality of Experience telemetry.

<details>
<summary><b>Table of Contents</b></summary>

- [Problems Solved](#problems-solved)
- [Clean-Core Open Media System & 3-Tier Compatibility Model](#clean-core-open-media-system--3-tier-compatibility-model)
- [Multi-Perspective Value & Cost-Benefit Summary](#multi-perspective-value--cost-benefit-summary)
- [Architecture Overview](#architecture-overview)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [14 `@openwebclient/*` Workspace Packages & 72 Components](#14-openwebclient-workspace-packages--72-components)
- [Smart TV Performance & Zero-Leak Highlights (`npm run bench:tv`)](#smart-tv-performance--zero-leak-highlights-npm-run-benchtv)
- [Documentation](#documentation)

</details>

---

## Problems Solved

Multi-platform streaming clients routinely duplicate UI primitives, spatial navigation, DRM/MSE recovery, ad tracking, and API adapters across separate Web, Smart TV, and Console codebases:

- **Framework lock-in & TV memory overhead:** Heavy virtual-DOM frameworks inflate bundle size and heap usage on low-RAM Smart TV WebViews (Tizen, webOS, VIDAA). This library ships **72 small, composable zero-framework Web Components** across **14 independently installable npm packages**, including a virtualized `sbc-recycler-rail` for 10,000+ item catalogs, mount-once `PatchableElement` + `<sbc-slider>`, live `<sbc-layout-inspector>` RFC-005 container debugging, and strictly gated muted ambient video previews (`canPlayAmbientPreview`).
- **Vendor-coupled backend calls:** Components hardcoding a single REST API cannot run against both commercial SVOD/OTT backends and self-hosted Jellyfin servers. Every controller consumes an injected `MediaBackendContract` (`packages/backend-contract/`).
- **Fragmented playback, ad & QoE stacks:** Unifying DASH/HLS playback (`packages/media-shaka/`), Widevine/PlayReady/FairPlay EME, VAST/VMAP/IMA/OMID/TrueX/SSAI/PAL ads (`packages/media-ads/`), BIF thumbnail scrubbing, concurrent-stream leases, and unload-safe QoE beacons (`packages/media-core/`) prevents regressions across 14 target devices.
- **Re-implemented deployment plumbing:** Rather than duplicating base-path routing, subpath deep links, or PR preview gates, all runtime and CI/CD platform concerns delegate directly to [`build-once-spa-platform`](https://github.com/build-once-spa/Build-Once-SPA-Platform).

---

## Clean-Core Open Media System & 3-Tier Compatibility Model

`openwebclient` is designed as a **Generic Clean-Core Open Media System**: a store-safe, vendor-neutral client library that separates core playback/UI primitives from optional external integrations:

| Tier | Scope & Supported Sources | Distribution & Security Posture |
| :--- | :--- | :--- |
| **Tier 1 — Core In-Box (Store-Safe)** | Local media files, generic HLS/DASH/MP4/M3U streams, public-domain / Creative Commons demo catalogs, Jellyfin, PeerTube, Owncast, OvenMediaEngine, and Custom OpenClient OTT. | Ships in-box with zero third-party trademarks, zero bundled scrapers, and zero proprietary secrets. |
| **Tier 2 — Opt-In Official Developer-API Adapters** | Separate, opt-in integrations using official public APIs and privacy-enhanced embeds (`youtube-nocookie.com`) with bring-your-own (BYO) or self-hosted OAuth credentials (`openclient-security-plane`). | Strictly opt-in; DRM (`@openwebclient/playback-drm`) and Ads (`@openwebclient/media-ads`) are wired as pluggable composition-root adapters. Operators remain responsible for configuring modules and content sources under applicable laws and provider terms. |
| **Tier 3 — Remote HTTP/JSON Provider Protocol** | `@openwebclient/backend-contract` L0/L1 REST/JSON + WebSocket contract for remote catalog, auth, and playback adapters. | Keeps distributed web, Smart TV, and mobile clients 100% static, decoupled, and vendor-neutral. |

> [!NOTE]
> **Non-Affiliation / No-Hosted-Content Notice:** `openwebclient` (`shared-browser-client-components`) is open-source media player software. It hosts no media content and is unaffiliated with any third-party streaming service.

---

## Multi-Perspective Value & Cost-Benefit Summary

In the live Workbench Home Overview, complete the 1-click dismissible **3-step Interactive Guided Walkthrough** (*Try the Cinema Player* → *Inspect Layout* → *Switch Role Perspective*) and compare all **6 stakeholder tabs** (**Product Designer · Staff Engineer · EM / PM · CTO · Founder / CEO · Academic / CS Researcher**).

*Baseline assumptions: 6-engineer client team across Web + 2 Smart TV/Console tracks, 24 releases/yr, `$150/eng-hr`, 10k-title catalog, 512–1024 MB TV RAM ceiling:*

| Dimension | Status Quo (Separate Web + TV Forks) | OpenClient (`@openwebclient/*`) | Quantified Delta |
| :--- | :--- | :--- | :--- |
| **Multi-Platform Duplication** | 2–3× UI/LRUD/player rewrites (`~260–340 eng-hrs/mo`) | 1 Custom Element suite + `DeviceContext` (`~100–130 eng-hrs/mo`) | **Saves `140–220 eng-hrs/mo` (`$252k–$396k/yr`)** |
| **Responsive & TV QA Triage** | Manual device-lab repros (`~40–60 eng-hrs/mo`) | Live `<sbc-layout-inspector>` + `0→1` sweep (`~10–15 eng-hrs/mo`) | **Saves `30–45 eng-hrs/mo` (`$54k–$81k/yr`)** |
| **Runtime Footprint & Leaks** | `140–220 KB` gzip framework shell; unbounded lists | `48.43 KB` gzip `core + platform`, `<= 14` DOM nodes @ `n = 10,000` | **`65–78%` smaller core; `0` leaks in 50-cycle soak** |
| **Emergency TV Hotfixes** | `7–14 days` OEM store review | `< 60s` remote SDUI + `BaseElement` kill-switches | **`> 99%` MTTR reduction** |

> **Full Reference:** See [Stakeholder ROI, Benchmarks & Platform Matrix](./docs/reference/stakeholder-roi-and-benchmarks.md) for the complete 6-role table, trade-offs (*where NOT to adopt*), 14-target matrix, and `build-once-spa-platform` delegation mapping.

---

## Architecture Overview

```mermaid
flowchart LR
    Core["Core Primitives (EventBus, Store, I18n, TCF Consent, OpsSignals, SW/SSR/WCAG, ThemeManager, Router)"] --> Media["Media & Ad Stack (Shaka MSE/EME, FairPlay/HDCP, AVPlay, VAST/VMAP/IMA/OMID/SSAI/PAL, Trickplay, libass, QoE)"]
    Platform["Platform Layer (14 Device Profiles, Input, SpatialNav, OEM Hooks/TTS, IAP, Automation)"] --> Components["72 Modular Web Components (14 @openwebclient/* Packages)"]
    Core --> Components
    Media --> Components
    Backend["Injected MediaBackendContract (OTT, Jellyfin REST + WebSocket /socket, InMemory + Retry/401)"] --> Components
    BOSP["build-once-spa-platform (runtime-base-path, vite, deploy-cli)"] --> Core
```

---

## Prerequisites

- **Node.js** `>= 22.18.0` (native TypeScript type-stripping supported for scripts and tests)
- **npm** `>= 10`
- **Chromium / Google Chrome** *(optional)* — automatically detected by `@build-once-spa/deploy-cli` for live Workbench headless browser smoke verification

---

## Getting Started

Consume the published umbrella package (`npm install shared-browser-client-components`) or granular `@openwebclient/*` scopes, or build and verify the `openwebclient/` monorepo locally:

```bash
npm install
npm run typecheck         # Strict TypeScript check (14 packages + Workbench + tests)
npm run lint              # AST RFC-001 + v2.49 structure checks (98 rules: 43 static / 55 semantic)
npm run build:packages    # Builds packages/*/dist/ for all 14 granular @openwebclient/* packages
npm run publish:plan      # Topologically plans component package publishing via @build-once-spa/npm-publisher
npm run publish:dry-run   # Runs npm publish --dry-run against an injectable registry (NPM_REGISTRY_URL)
npm run build             # Builds dist-lib/ + Workbench SPA + stamps version.json
npm run bench:tv          # Enforces Smart TV gzipped bundle-size budgets across all domains & 72 Web Components
npm run quality:check     # Enforces PR template quality contract via @build-once-spa/deploy-cli
npm run rfc:score         # Scores PR diff against pinned RFC v2.49 manifest (98 rules: 43 static / 55 semantic)
npm test                  # Runs unit, contract, SDUI, Display Matrix, ambient preview, TV budget & Chromium smoke tests
npm run dev:edge          # Serves Workbench SPA via Vite preview simulator
```

> **VS Code / IDE TypeScript References:** Run `npm install` and `npm run build:packages` to emit `@openwebclient/*` `dist/*.d.ts`, then run **TypeScript: Restart TS Server** (`Cmd+Shift+P`) if the editor was opened beforehand. Never run `git add -A` while `#337` is open (a real `node_modules/` directory shows `D node_modules` in `git status`).

---

## 14 `@openwebclient/*` Workspace Packages & 72 Components

Every package under `packages/` ships its own `README.md` with Configuration & Data Contract tables ([RFC-001 Section 10.10](https://github.com/bbcawodu/engineering-rfcs)) and Node `package.json` `#...` subpath imports (`#150` living package docs sync). The root `shared-browser-client-components` umbrella also exposes subpath entrypoints `./core`, `./platform`, `./backend`, `./media`, `./components`, `./theme`, and ES2017 `./legacy`:

| Workspace Package | Layer & Responsibility | Docs |
| :--- | :--- | :--- |
| **`@openwebclient/core`** | EventBus, ReactiveStore, ClientRouter, I18n, FeatureFlags, Bandits, SDUI, Consent, OpsSignals, ViewportReclaimer, SSR & Safe Storage | [README](./packages/core/README.md) |
| **`@openwebclient/platform`** | 14-target `DeviceContext`, Spatial DOM & LRUD/Gamepad Input, Tizen Media Keys, App Lifecycle Guard, Wake Lock, OEM Billing & TTS | [README](./packages/platform/README.md) |
| **`@openwebclient/backend-contract`** | DI `MediaBackendContract`, single-flight `401` HTTP client, retry/backoff, `ServerRegistry` & `InMemory` fixtures | [README](./packages/backend-contract/README.md) |
| **`@openwebclient/backend-jellyfin`** | Live Jellyfin `10.9+/10.10+` REST + `/socket` WebSocket adapter, `MediaBrowser` auth, SyncPlay & dynamic `DeviceProfile` | [README](./packages/backend-jellyfin/README.md) |
| **`@openwebclient/backend-ott`** | Commercial OTT REST adapter with single-flight `401` refresh & terminal `4xx` vs. transient `5xx`/`429` isolation | [README](./packages/backend-ott/README.md) |
| **`@openwebclient/media-core`** | `PlaybackEngine`, Predictive Pre-Warmer, QoE Beacons, Stream Keep-Alive, BIF, ASS/JASSUB & VLC Stream Resolver | [README](./packages/media-core/README.md) |
| **`@openwebclient/media-shaka`** | Shaka Player DASH/HLS adapter, 0ms Prefetch, EME DRM, FairPlay cert rotation, HDCP caps & Tizen AVPlay | [README](./packages/media-shaka/README.md) |
| **`@openwebclient/media-ads`** | Clean-room VAST 3.0/4.x, VMAP 1.0, SSAI stitched timeline + seek-lock, IMA, OMID, TrueX & Google PAL nonce | [README](./packages/media-ads/README.md) |
| **`@openwebclient/media-books`** | Zero-dependency ZIP/CBZ/EPUB/PDF archive decoders with ZIP-slip protection and leak-free `ObjectURL` cleanup | [README](./packages/media-books/README.md) |
| **`@openwebclient/ui-kit`** | `BaseElement`, RFC-005 Display Matrix, `<sbc-layout-inspector>`, `canPlayAmbientPreview`, 5 themes & 26 core/primitive elements | [README](./packages/ui-kit/README.md) |
| **`@openwebclient/ui-player`** | Player elements (`sbc-video-player`, `sbc-cast-picker`, `sbc-subtitle-previewer`, `sbc-content-rating-bug`, `sbc-live-badge`, `sbc-skip-button`, `sbc-qos-hud`, `sbc-source-launcher`) | [README](./packages/ui-player/README.md) |
| **`@openwebclient/ui-catalog`** | Discovery, gated hero (`sbc-hero`), SDUI, photos (`sbc-photo-viewer`), community, downloads, account, paywall & 10k-item `sbc-recycler-rail` | [README](./packages/ui-catalog/README.md) |
| **`@openwebclient/ui-live` / `books` / `music` / `admin`** | Focused opt-in vertical packages (Live TV & SyncPlay, CBZ/EPUB/PDF Reader, Music Hub & Mini Player, Admin Console & Wizard) | [ui-live](./packages/ui-live/README.md) · [ui-books](./packages/ui-books/README.md) · [ui-music](./packages/ui-music/README.md) · [ui-admin](./packages/ui-admin/README.md) |
| **`@openwebclient/data-types` / `primitives` / `ui-tokens`** | Wave-0 zero-dependency contracts, runtime primitives & design/motion/surface tokens (deterministic math via `@build-once-spa/math`) | [data-types](./packages/data-types/README.md) · [primitives](./packages/primitives/README.md) · [ui-tokens](./packages/ui-tokens/README.md) |

> **Deep Dive:** See [Backend DI, Production Media Stack & 14 Packages](./docs/reference/backend-and-media-stack.md) for adapter capabilities, retry/backoff contracts, and full media/ad/telemetry module coverage.

---

## Smart TV Performance & Zero-Leak Highlights (`npm run bench:tv`)

Measured from compiled `packages/*/dist/` ES modules (`zlib.gzipSync` level 9, unminified) and enforced in CI:

- **`@openwebclient/core` + `@openwebclient/platform`:** **48.43 KB gzip** (`core` 29.77 KB `<= 30 KB` + `platform` 18.66 KB `<= 25 KB`; combined `<= 55 KB`).
- **Full 14-Package Library (363 files, 0 React / 0 Vue):** **217.39 KB gzip** (`<= 230 KB` cap).
- **10,000-Item Recycler & 50-Cycle Soak:** `<= 14` DOM nodes mounted (`computeVirtualWindow`), `0` leaked `ObjectURL`s, and `1` worker dispose on `JASSUB` disconnect.

See all domain breakdowns in [Stakeholder ROI, Benchmarks & Platform Matrix](./docs/reference/stakeholder-roi-and-benchmarks.md#3-smart-tv-performance--zero-leak-benchmarks-npm-run-benchtv).

---

## Documentation

- [Documentation Hub (Diataxis)](docs/README.md) — guided reading tracks across Tutorials, How-To Guides, Reference, and Explanation
- [Visual Walkthrough & Demo Guide (`DEMO.md`)](DEMO.md) — verified Workbench screenshots (`/` vs `/previews/pr-142/`), dual-backend DI & 14-package publish walkthroughs
- [Architecture Guide](docs/explanation/architecture.md) — layered architecture, reactive store, EventBus plugins, DI adapters, and playback/ad/QoE pipelines
- [Directory Structure](docs/reference/directory-structure.md) — annotated map of `packages/`, `workbench/`, `scripts/`, and `tests/`
- [Testing & CI Guide](docs/how-to/testing-and-ci.md) — unit/contract suites, headless Chromium smoke checks, and RFC-001 `v2.49` quality gates
- [Localization Guide](docs/how-to/localization.md) — built-in locales, pluralization, RTL `ar-SA` support, and adding translations
- [Contributing Guidelines](CONTRIBUTING.md) — TypeScript strictness, RFC-001 `v2.49` rules (`#358`, `#359`, `#152`, `#150`), and PR requirements
- [Security Policy](SECURITY.md) — vulnerability reporting, PoC standards, and security boundaries
- [Code of Conduct](CODE_OF_CONDUCT.md) — community participation standards

---

## Where to Go Next

- **Status:** You have the library overview, 14-package taxonomy, and `v2.49` verification workflow.
- **Next Logical Steps:** [**🎬 Visual Walkthrough & Boundary Proof (`DEMO.md`) →**](./DEMO.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🤝 Contributing Guide →**](./CONTRIBUTING.md)
