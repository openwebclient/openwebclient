<div align="center">

# Architecture Guide

**`shared-browser-client-components` — Layered modules, unidirectional reactive store, DI backends, EventBus plugins & media/ad/QoE pipeline**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../../README.md)
[![Directory Structure](https://img.shields.io/badge/Docs-Directory%20Map-6366f1.svg)](../reference/directory-structure.md)
[![Testing & CI](https://img.shields.io/badge/Docs-Testing%20%26%20CI-22c55e.svg)](../how-to/testing-and-ci.md)

[<kbd>&nbsp;README&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Directory Structure&nbsp;</kbd>](../reference/directory-structure.md) [<kbd>&nbsp;Testing & CI&nbsp;</kbd>](../how-to/testing-and-ci.md) [<kbd>&nbsp;Localization&nbsp;</kbd>](../how-to/localization.md)

</div>

<details>
<summary><b>Table of Contents</b></summary>

- [Design Principles](#design-principles)
- [Layered Module Architecture](#layered-module-architecture)
- [L0 Stratification & Frozen Runtime Kernel (`packages/data-types/src/`)](#l0-stratification--frozen-runtime-kernel-packagesdata-typessrc)
- [Core & State Architecture (`packages/core/src/`)](#core--state-architecture-packagescoresrc)
- [Backend HTTP Resilience & DI (`packages/backend-contract/src/`)](#backend-http-resilience--di-packagesbackend-contractsrc)
- [Media, Ad & QoE Pipeline (`packages/media-*/src/`)](#media-ad--qoe-pipeline-packagesmedia-src)

</details>

---

## Design Principles

`shared-browser-client-components` is structured around four strict invariants:

1. **Zero Framework Coupling:** Modular UI components are standard Custom Elements (`HTMLElement` + Shadow DOM) published across 14 granular `@openwebclient/*` workspace packages—no React, Vue, or runtime virtual DOM.
2. **Dependency-Injected Backend (`MediaBackendContract`):** Every view and media controller consumes an abstract contract (`packages/backend-contract/src/contract.ts`), enabling identical UI and playback stacks against both commercial OTT/SVOD APIs (`packages/backend-ott/src/`) and Jellyfin servers (`packages/backend-jellyfin/src/`).
3. **Unidirectional Reactive State & EventBus Plugins:** Application state lives in a reactive signal store (`packages/core/src/store/`) accessed through `store.select()` and `createComputed()`; cross-cutting concerns (analytics, QoE beacons, player QoS, concurrent-stream leases) attach as lifecycle-managed EventBus plugins (`packages/core/src/pluginRegistry.ts`).
4. **Platform Isolation & Build-Once Delegation:** Device detection and spatial/remote/gamepad input stay inside `packages/platform/src/`, while base-path resolution, subpath deep-link routing, and `file://` packaged TV behavior delegate directly to `@build-once-spa/runtime-base-path`.

---

## Layered Module Architecture

```mermaid
flowchart TD
    DataTypes["L0: @openwebclient/data-types (Zero-dependency frozen enums, guards, contracts)"]
    BOSP["build-once-spa-platform (@build-once-spa/runtime-base-path, vite, deploy-cli)"]
    Core["L1: packages/core/src (EventBus, Store, I18n, TCF Consent, OpsSignals, SW/SSR/WCAG, ThemeManager, Router, Plugins)"]
    Platform["L1: packages/platform/src (14 Device Profiles, Input, SpatialNav, OEM Hooks/TTS, Tizen/webOS/Console IAP, Automation)"]
    Backend["L1: packages/backend-contract + backend-ott + backend-jellyfin (MediaBackendContract, HttpClient + Retry/401, REST + WebSocket, InMemory)"]
    Media["L1/L2: packages/media-core + playback-driver-html + media-shaka + media-ads + media-books"]
    Components["L2: packages/ui-kit + ui-catalog + ui-player + ui-account + ui-live + ui-books + ui-music (Modular sbc-* Custom Elements)"]

    DataTypes --> Core
    DataTypes --> Platform
    DataTypes --> Backend
    DataTypes --> Media
    DataTypes --> Components
    BOSP --> Core
    BOSP --> Platform
    Core --> Backend
    Core --> Media
    Platform --> Media
    Platform --> Components
    Backend --> Components
    Media --> Components
```

---

## L0 Stratification & Frozen Runtime Kernel (`packages/data-types/src/`)

Every multi-package media client eventually hits the same scaling problem: if UI components, playback drivers, and state engines all define their own status strings, event names, or error codes, packages start importing from each other to share constants and create circular dependencies.

`openwebclient` prevents this by placing **`@openwebclient/data-types`** at **Layer 0 (L0)** of a strictly acyclic dependency graph (DAG). Its `package.json` declares `"dependencies": {}`—it imports zero workspace packages and zero third-party runtime packages. Higher layers (`core`, `media-core`, `playback-driver-html`, `ui-player`, `ui-account`) depend downward on `@openwebclient/data-types/*` subpaths, and `data-types` never depends upward on any of them.

### Closed-World Frozen Constants & Runtime Guards

Instead of TypeScript-only `enum`s or scattered string literals, L0 exports **`Object.freeze(...)`** lookup tables paired with **`ReadonlySet`-backed type guards**. Each constant object is marked `/*#__PURE__*/` for tree-shaking and exposes both a compile-time union type and a runtime validator:

- **`PLAYBACK_STATUS` / `isPlaybackStatus`** (`packages/data-types/src/player/enums.ts`): Closed-world lifecycle states (`idle`, `loading`, `ready`, `playing`, `paused`, `buffering`, `ad-break`, `ended`, `error`).
- **`PLAY_METHOD` / `isPlayMethod`** (`packages/data-types/src/player/enums.ts`): Backend delivery modes (`DirectPlay`, `DirectStream`, `Transcode`).
- **`MEDIA_ERROR_CODE` / `isMediaErrorCode`** (`packages/data-types/src/player/enums.ts`): HTML5 `MediaError` numeric codes (`1..4`: `ABORTED`, `NETWORK`, `DECODE`, `SRC_NOT_SUPPORTED`).
- **`PLAYER_EVENT` / `isPlayerEvent`** (`packages/data-types/src/playerEvents.ts`): Canonical `player:*` EventBus identifiers (`player:loaded`, `player:play`, `player:transcode-fallback`, `player:error`, etc.).

```ts
// packages/data-types/src/player/enums.ts
export const PLAYBACK_STATUS = /*#__PURE__*/ Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  BUFFERING: 'buffering',
  AD_BREAK: 'ad-break',
  ENDED: 'ended',
  ERROR: 'error',
} as const);

export type PlaybackStatus = (typeof PLAYBACK_STATUS)[keyof typeof PLAYBACK_STATUS];

export const PLAYBACK_STATUSES: readonly PlaybackStatus[] = /*#__PURE__*/ Object.freeze(
  Object.values(PLAYBACK_STATUS),
);

const PLAYBACK_STATUS_SET: ReadonlySet<string> = new Set<string>(PLAYBACK_STATUSES);

export const isPlaybackStatus = (value: unknown): value is PlaybackStatus =>
  typeof value === 'string' && PLAYBACK_STATUS_SET.has(value);
```

### Feeding L1/L2 Packages in a Strictly Acyclic DAG

Because L0 carries both the frozen values and the runtime guards, L1 and L2 packages share exact semantics without coupling to each other's implementations:

- **L1 (`@openwebclient/media-core`):** `createInitialPlaybackState` (`packages/media-core/src/playback/initialState.ts`) initializes `status: PLAYBACK_STATUS.IDLE` and `playMethod: PLAY_METHOD.DIRECT_STREAM`. When a hardware decode error occurs, `evaluateMediaErrorTransition` (`packages/media-core/src/playback/decodeFallback.ts`) uses L0 constants to decide between a bounded `DirectPlay` -> `Transcode` fallback or terminal error:

```ts
// packages/media-core/src/playback/decodeFallback.ts
import { MEDIA_ERROR_CODE, MEDIA_ERROR_NAME, PLAY_METHOD, PLAYBACK_STATUS, PLAYER_EVENT } from '@openwebclient/data-types/player';

if (state.playMethod === PLAY_METHOD.DIRECT_PLAY && isDecodeError && attempts < maxAttempts) {
  return {
    nextState: { ...state, status: PLAYBACK_STATUS.PLAYING, playMethod: PLAY_METHOD.TRANSCODE, streamUrl: nextUrl, positionSec: 0 },
    nextAttempts: attempts + 1,
    eventName: PLAYER_EVENT.TRANSCODE_FALLBACK,
    extra: { reason: MEDIA_ERROR_NAME.DECODE, previousPlayMethod: PLAY_METHOD.DIRECT_PLAY, playMethod: PLAY_METHOD.TRANSCODE },
  };
}
```

- **L1/L2 Drivers (`@openwebclient/playback-driver-html`):** `videoErrorHandler.ts` reads `MEDIA_ERROR_CODE.DECODE` and `PLAYER_EVENT.ERROR` from `@openwebclient/data-types/player` to normalize HTML5 `<video>` errors onto the EventBus without importing `media-core`'s internal state machine.
- **L2 UI Components (`@openwebclient/ui-player`, `@openwebclient/ui-account`):** Controllers in `ui-player` import `PLAYER_COMMAND` and `PLAYER_EVENT` from `@openwebclient/data-types/player`, while `ui-account` imports `ProfileRecord` (`@openwebclient/data-types/backend`) and `toUserSafeError` (`@openwebclient/data-types/error`)—keeping every arrow pointing strictly downward toward L0.

---

## Core & State Architecture (`packages/core/src/`)

- **EventBus (`packages/core/src/eventBus.ts`):** Typed pub/sub with `on`, `once`, wildcard `*`, and bounded event history for diagnostics.
- **Reactive Store & Signals (`packages/core/src/store/`):** Signal-backed state container (`createReactiveStore`, `createSignal`, `createComputed`, `BUILT_IN_REDUCERS`, `createDefaultClientState`) with slice updates and `store.select()` deduplicated via `Object.is`.
- **Plugin Registry (`packages/core/src/pluginRegistry.ts`):** Manages self-registering EventBus plugins (`install` / `destroy` symmetry) such as `createAppAnalyticsPlugin` (`packages/core/src/createAppAnalyticsPlugin.ts`), `createPlayerAnalyticsPlugin` (`packages/media-core/src/plugins/createPlayerAnalyticsPlugin.ts`), `createPlayerQoSPlugin` (`packages/media-core/src/plugins/createPlayerQoSPlugin.ts`), `createQoeBeaconTransport`, and `createStreamKeepAlivePlugin`.
- **Network Monitor (`packages/core/src/networkMonitor.ts`):** Tracks `navigator.onLine` + browser `online`/`offline` transitions and emits `network:online` / `network:offline` events.
- **Client Router, Deep-Links & Page State (`packages/core/src/router/`):** `createClientRouter` delegates base-path stripping, subpath asset URLs, and `file://` hash routing directly to `@build-once-spa/runtime-base-path`. `createDeepLinkCoordinator` holds cold-start deep-links (`/watch/:id?t=...`) through compliance/auth/profile/maturity gates and resumes them automatically; `createPageStateSaver` preserves per-route scroll offsets, rail indices, and spatial focus with bounded LRU eviction.
- **Compliance Gates & OEM IAP Billing (`packages/core/src/complianceGate.ts`, `packages/platform/src/billing/`):** `evaluateComplianceGate` enforces priority-ordered `force-update` (semver check), `session-expired`, `tos`, and `onboarding` gates. `createIapBillingAdapter` injects OEM store bridges (`tizen-checkout`, `webos-store`, `playstation-store`, `xbox-store`) with trial eligibility evaluation and QR/web fallback.

---

## Backend HTTP Resilience & DI (`packages/backend-contract/src/`)

`createJsonHttpClient` (`packages/backend-contract/src/httpClient.ts` + `httpRetry.ts`) wraps `fetch` for all live backend adapters:

- **Single-Flight 401 Token Refresh:** When multiple concurrent requests receive HTTP `401`, only one `onUnauthorized()` refresh executes; queued callers wait for the shared refresh promise and replay once with the fresh bearer token.
- **Retry & Backoff:** Transient network exceptions and retryable status codes (`408`, `429`, `500`, `502`, `503`, `504`) retry with bounded exponential backoff, full jitter, and `Retry-After` header support (delta seconds or HTTP-date).

---

## Media, Ad & QoE Pipeline (`packages/media-*/src/`)

- **Adaptive Playback & DRM (`packages/media-shaka/src/`):** `createShakaEngineAdapter` (`shaka/createShakaEngineAdapter.ts`) configures Google Shaka Player for both MPEG-DASH (`.mpd`) and HLS (`.m3u8`) using buffer budgets and DRM priorities derived from `DeviceContext`. `createVideoElementDriver` (`driver/createVideoElementDriver.ts`) adds Smart TV MSE micro-gap jump recovery and live QoS snapshots, while `createDrmController` (`drm/createDrmController.ts`) negotiates W3C EME key systems and surfaces HDCP `output-restricted` / `expired` states.
- **Ad Standards & SSAI (`packages/media-ads/src/`):**
  - `parseVastXml` (`vastParser.ts`): Clean-room VAST 3.0/4.x linear XML parser (media files, click-through, skip offset, impressions, quartile tracking events).
  - `createSsaiTimeline` (`ssaiTimeline.ts`): Bidirectional `contentTime <-> streamTime` translator for Server-Side Ad Insertion with `resolveSeek()` mid-roll seek-lock enforcement.
  - `createPalNonceAdapter` (`palNonce.ts`): Dependency-injected Google Programmatic Access Library (PAL) nonce loader with graceful fallback when blocked or unavailable.
- **Concurrent-Stream Keep-Alive (`packages/media-core/src/plugins/createStreamKeepAlivePlugin.ts`):** Listens to `playback:start`, `playback:stop`, and `playback:ended` on the EventBus; renews backend leases on a configurable interval, emits `BEX-STREAM-LIMIT-REACHED` on HTTP `409` / concurrency eviction, and releases leases on stop or page unload.
- **Batched QoE Beacon Transport (`packages/media-core/src/plugins/createQoeBeaconTransport.ts`):** Batches QoE playback events into Mux/OTel-style payloads, flushes on threshold/timer/terminal events (`playback:ended`, `playback:error`), retries transient delivery failures with bounded queue retention, and uses `navigator.sendBeacon` on `pagehide`/`visibilitychange`.
- **Visual BIF Scrubbing & Live Lifecycle (`packages/ui-player/src/`, `packages/ui-catalog/src/flows/`, `packages/ui-live/src/`):**
  - `createBifThumbPreview` (`packages/ui-player/src/bifThumbPreview.ts`) extracts JPEG frame slices via `parseBif` (`packages/media-core/src/bifParser.ts`), creates `Blob` ObjectURLs for `<img id="scrub-thumb">`, and revokes previous URLs on frame change and `disconnectedCallback` to prevent Smart TV memory leaks.
  - `SbcVideoPlayer` (`packages/ui-player/src/SbcVideoPlayer.ts`) displays timed content-rating overlays (`#rating-overlay`), live DVR behind-edge Catch-Up / `#btn-jump-live` controls, and emits `sbc-live-ended` when live broadcasts conclude.
  - `SbcEndSlate` (`packages/ui-catalog/src/flows/SbcEndSlate.ts`) drives post-play Up Next countdowns and Similar title transitions; `SbcLiveCountdown` (`packages/ui-live/src/SbcLiveCountdown.ts`) renders live event scheduling states (`upcoming`, `live`, `ended`).

---

## CS, Algorithmic & Systems-Design Foundations

`shared-browser-client-components` applies bounded-resource algorithms and strict module-graph invariants for constrained Smart TV and browser runtimes:

- **Bounded Sliding Window Virtualization (`packages/ui-recycler`):** Maintains a fixed-size DOM viewport window `[startIndex, endIndex]` over large catalogs (`O(1)` live DOM nodes regardless of total item count `N`), preventing Smart TV memory exhaustion on 10,000+ item rails.
- **Monotonic Adaptive Bitrate & Multi-CDN Steering (`packages/playback-steering/src/createMultiCdnSteeringEngine.ts`):** Evaluates bitrate-ladder and CDN-health predicates monotonically against `DeviceContext` capability ceilings so transient throughput dips do not trigger oscillatory quality thrashing.
- **DAG Package Import Boundaries (`packages/ui-account`):** Enforces acyclic package layering (`core` -> `platform` / `backend-contract` -> `ui-*`) so account and server-auth flows never introduce circular dependencies into shared primitives.
- **Polymorphic State Machines (`#335`) & Typed Error Taxonomy (`#324`):** Planned discriminated-union FSMs (`#335`) for playback/auth lifecycle transitions and a structured error taxonomy (`#324`) separating retryable transport faults from terminal DRM or policy errors.
