<div align="center">

# `@openwebclient/core` — SDUI, Telemetry, Consent & Web Contracts

**Complete configuration and data contracts for `TelemetryPipeline`, `OpsSignals`, `ViewportReclaimer`, `ConsentManager`, `PersistedStorage`, `PwaManager`, `SsrDocument`, `ThemeManager`, `ExperimentEngine`, and `@openwebclient/core/sdui`.**

![Version](https://img.shields.io/badge/version-0.1.9-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**← `@openwebclient/core` README**](../README.md) &nbsp;·&nbsp; [**📡 Telemetry & Memory →**](#telemetry-operational-signals--viewport-memory-reclamation) &nbsp;·&nbsp; [**🔐 Consent, PWA & SSR →**](#consent-persistence-pwa-ssr--display-preferences) &nbsp;·&nbsp; [**🧩 SDUI Engine →**](#server-driven-ui-sdui-layout-engine-openwebclientcoresdui) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../../README.md)

</div>

---

## Telemetry, Operational Signals & Viewport Memory Reclamation

Source modules: [`src/telemetry/index.ts`](../src/telemetry/index.ts) · [`src/telemetry/opsSignals/index.ts`](../src/telemetry/opsSignals/index.ts) · [`src/memory/createViewportReclaimer.ts`](../src/memory/createViewportReclaimer.ts)

| Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreateTelemetryPipelineOptions` | `deviceContext` | `TelemetryDeviceContextLike \| null` | `null` | Populates `targetId` (default `'unknown'`) and `clientClass` (default `'browser'`). |
| `CreateTelemetryPipelineOptions` | `sinks` | `ReadonlyArray<(env: TelemetryEnvelope) => void>` | `[]` | Synchronous fan-out listeners receiving frozen envelopes. |
| `CreateTelemetryPipelineOptions` | `eventBus` | `EventBus \| null` | `null` | Optional bus hook for telemetry diagnostics. |
| `CreateTelemetryPipelineOptions` | `sessionId` | `string` | `` `sess-${Date.now().toString(36)}` `` | Attached to every emitted `TelemetryEnvelope`. |
| `CreateTelemetryPipelineOptions` | `initialContext` | `Record<string, unknown>` | `{}` | Baseline context merged under per-event `properties`. |
| `CreateTelemetryPipelineOptions` | `maxQueueSize` | `number` | `200` | Clamped to `>= 1`; oldest entry evicted when full (`droppedCount++`). |
| `CreateOpsSignalsClientOptions` | `endpointUrl` | `string \| null` | `null` | Neutral ingest URL (e.g., `/v1/ops/signals`); `null` runs in local-only snapshot mode. |
| `CreateOpsSignalsClientOptions` | `app` | `string` | `'openclient-spa'` | Application identifier included in posted batch payload. |
| `CreateOpsSignalsClientOptions` | `targetId` | `string` | `'desktop-web'` | Default device target tag on recorded signals. |
| `CreateOpsSignalsClientOptions` | `sessionId` | `string` | `` `ops-${Date.now().toString(36)}` `` | Deterministically hashed against `sampleRate` for session sampling. |
| `CreateOpsSignalsClientOptions` | `sampleRate` | `number` | `1` | `<= 0` disables all emission; `>= 1` samples 100%; `0..1` hashes `sessionId`. |
| `CreateOpsSignalsClientOptions` | `maxQueueSize` | `number` | `50` | Clamped to `>= 5`; FIFO ring-buffer cap for queued signals. |
| `CreateOpsSignalsClientOptions` | `batchSize` | `number` | `15` | Clamped to `1..maxQueueSize`; triggers automatic `flush(false)` when reached. |
| `CreateOpsSignalsClientOptions` | `flushIntervalMs` | `number` | `15000` (if `endpointUrl`) else `0` | Periodic flush interval in ms; timer is `.unref()`'d in Node runtimes. |
| `CreateOpsSignalsClientOptions` | `consentManager` | `ConsentManager \| null` | `null` | Gates all signal kinds except `'runtime_error'` on `canTrack('analytics')`. |
| `CreateOpsSignalsClientOptions` | `sendBeaconImpl` / `fetchImpl` | DI functions | `navigator.sendBeacon` / `fetch` | Unload flushes prefer `sendBeaconImpl`, falling back to `fetch(..., { keepalive: true })`. |
| `CreateOpsSignalsClientOptions` | `attachBrowserListeners` | `boolean` | `true` | Registers `pagehide`, `visibilitychange`, `error`, and `unhandledrejection` handlers; cleaned up on `destroy()`. |
| `ViewportReclaimerOptions` | `rootMargin` | `string` | `'320px 0px'` | `IntersectionObserver` hysteresis overscan band preventing thrash on micro-scrolls. |
| `ViewportReclaimerOptions` | `reclaimDelayMs` | `number` | `1200` | Clamped to `>= 0`; eviction cooldown cancelled if target re-enters viewport or `isPinned()` returns `true`. |
| `ViewportReclaimerOptions` | `observerFactory` | `(cb, init) => ViewportObserverLike` | Browser `IntersectionObserver` | DI seam for deterministic unit tests and SSR environments. |

---

## Consent, Persistence, PWA, SSR & Display Preferences

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createConsentManager(options)` | `tcfApi` / `oneTrust` | `TcfApiLike \| null` / `OneTrustLike \| null` | `null` / `null` | DI CMP hooks queried by `syncFromCmp()` (OneTrust groups `C0002`/`C0003`/`C0004`, IAB TCF v2.2 `getTCData`). |
| `createConsentManager(options)` | `initial` | `Partial<ConsentSnapshot>` | `{ gdprApplies: false, ccpaDoNotSell: false, tcString: '' }` | `necessary` is always `true`; when `gdprApplies` is `true`, non-necessary categories default `false`. |
| `createPersistedStorage(options)` | `namespace` / `schemaVersion` | `string` / `number` | `'openclient'` / `1` | Keys stored as `${namespace}:${key}`; mismatched `schemaVersion` or expired `ttlMs` auto-evicts and returns `fallback`. |
| `createPersistedStorage(options)` | `backend` | `StorageBackendLike \| null` | `localStorage` or in-memory `Map` | Quota/security exceptions are caught safely; `set()` returns `boolean`. |
| `createPwaManager(options)` | `scriptUrl` / `scope` | `string` / `string` | `'./sw.js'` / `'./'` | Base-path-relative Service Worker registration; emits `pwa:registered`, `pwa:update-ready`, `pwa:update-applied`. |
| `ServiceWorkerConfig` | `cacheVersion` / `precacheUrls` | `string` / `ReadonlyArray<string>` | Required (`'v1'` / `['./', './index.html']` fallback) | Sanitizes `cacheVersion` to `[a-zA-Z0-9._-]`; sets `CACHE_NAME = openclient-shell-${version}`. |
| `ServiceWorkerConfig` | `apiPathPrefixes` / `offlineFallbackUrl` | `ReadonlyArray<string>` / `string` | `['/api/', '/Items', '/Users', '/Sessions']` / `'./index.html'` | API routes use Network-First; static assets use Cache-First; navigations fall back to `offlineFallbackUrl`. |
| `SsrDocumentInput` | `lang` / `dir` / `scriptSrc` | `string` / `'ltr' \| 'rtl'` / `string` | `'en-US'` / `'ltr'` / `'./assets/index.js'` | Escapes `<`, `>`, `&`, `\u2028`, `\u2029` in `serializeInitialStateSafe()` to prevent XSS in inline hydration scripts. |
| `DisplayPreferences` (`createThemeManager`) | `themeId` / `density` / `backdropOpacity` / `customCss` | `BuiltInThemeId` / `'comfortable' \| 'compact'` / `number` / `string` | `'jellyfin-dark'` / `'comfortable'` / `0.35` / `''` | Presets: `'midnight'`, `'jellyfin-dark'`, `'purple-haze'`, `'high-contrast'`, `'light'`; `backdropOpacity` clamped `0..1`; `customCss` strips `</style` and caps at `16,384` chars. |
| `createExperimentEngine(options)` | `featureFlags` / `eventBus` / `rng` | `Pick<FeatureFlags, 'isEnabled'> \| null` / `EventBus \| null` / `() => number` | `null` / `null` / `Math.random` | Runs `'deterministic-ab'` (FNV-1a), `'thompson-sampling'`, `'ucb1'`, and `'epsilon-greedy'` bandits with `minExplorationFloor` (default `0.05`), `killSwitchFlag` control fallback, deduplicated `experiment:exposure`, and `experiment:reward` telemetry. |

---

## Server-Driven UI (SDUI) Layout Engine (`@openwebclient/core/sdui`)

> **Key Terms:** **SDUI** = versioned JSON home/discovery layouts without OEM store releases · **ETag (`If-None-Match`)** = fingerprint returning `304 Not Modified` · **SWR** = render cached layout immediately while revalidating · **Fallback Registry** = degrades unknown `componentType` via `fallbackSection` or skip.

| Interface / Factory | Field | Type | Default | Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `SduiPageDocument` | `schemaVersion` | `number` | `1` | Must match `SUPPORTED_SDUI_SCHEMA_VERSION` (`1`). |
| `SduiPageDocument` | `layoutId` / `etag` | `string` / `string` | Required | Layout ID and cache fingerprint; optional `ttlSeconds` (`>= 0`) overrides `defaultTtlMs`. |
| `SduiPageDocument` | `sections` | `readonly SduiSectionNode[]` | Required | Ordered slots (`id`, `componentType`, optional `props`, `actions`, `visibilityRules`, `killSwitchKey`, `experimentKey`/`variants`, `fallbackSection`, max depth `4`). |
| `SduiVisibilityRule` | `clientClasses` / `excludeClientClasses` | `readonly string[]` | `undefined` | Include/exclude device classes (`'browser'`, `'smart-tv'`, `'console'`). |
| `SduiVisibilityRule` | `requiredCapabilities` / `disableOnLowMemory` | `readonly string[]` / `boolean` | `undefined` / `false` | Requires named capabilities; hides slot when `lowMemoryMode` or `videoCapabilityProfile.lowMemoryMode` is `true`. |
| `SduiResolveOptions` | `capabilityContext` | `SduiCapabilityContext \| null` | `null` | Structural subset compatible with `@openwebclient/platform` `DeviceContext`. |
| `SduiResolveOptions` | `allowedComponentTypes` | `readonly string[] \| ReadonlySet<string> \| Readonly<Record<string, string>> \| null` | `null` | Allowlist; unknown types degrade via `fallbackSection` (`maxFallbackDepth <= 3`) or skip. |
| `SduiResolveOptions` | `featureFlags` / `killSwitches` | `Pick<FeatureFlags, 'isEnabled'> \| null` / `Record<string, boolean> \| Set<string> \| null` | `null` | Suppresses section when `isEnabled(key, true) === false` or kill-switch active. |
| `SduiResolveOptions` | `experimentEngine` / `banditArms` / `subjectId` | `Pick<ExperimentEngine, 'assign'> \| null` / `Record<string, string> \| null` / `string` | `null` / `null` / `'anonymous'` | Selects variant arm (`banditArms` overrides `experimentEngine.assign()`) and merges `componentType`, `props`, `actions`. |
| `SduiClientOptions` | `endpointUrl` / `fetchImpl` / `storage` | `string` / `SduiFetchImpl` / `PersistedStorage \| null` | Required / `fetch` / `createPersistedStorage()` | Throws `TypeError` on blank `endpointUrl`; sends `If-None-Match`; defaults `defaultTtlMs: 60000`, `cacheKey: 'sdui:layout:default'`. |
| `SduiClientOptions` | `staticFallbackDocument` | `SduiPageDocument \| null` | `null` | Offline fallback (`source: 'static-fallback'`) when cold boot fails without cache. |

### Before vs. After: TV Storefront Releases vs. JSON SDUI

*4 certified storefronts (Tizen, webOS, PlayStation, Xbox), 2 layout updates/mo, 10–14 days OEM review + ~6 eng-hrs/storefront at `$125/hr`:*

| Dimension | Hardcoded Layouts | `@openwebclient/core/sdui` + `<sbc-sdui-page>` | Delta |
| :--- | :--- | :--- | :--- |
| **Lead Time** | 10–14 days | `< 60 s` (JSON + SWR/ETag) | **99%+ faster** |
| **Release Effort** | ~48 eng-hrs/mo | ~4–6 eng-hrs/mo | **~42–44 hrs/mo saved (~$63K–$66K/yr)** |
| **Legacy TV Safety** | Binary fork / crash | `fallbackSection` (`<= 3` depth) | Zero binary rebuilds |
| **Non-Goals** | — | Keep player HUD, DRM, and 60fps animations native | Preserves media runtime isolation |

### SDUI Resolution Precedence & Offline Fallbacks

- **SDUI Resolution Precedence:** `validateSduiDocument()` schema & sanitizer -> `visibilityRules` capability check -> `killSwitchKey` suppression (`fallbackSection` or skip) -> Bandit `experimentKey`/`variants` arm merge -> `allowedComponentTypes` check (`fallbackSection` up to `maxFallbackDepth`, else skip) -> final `sanitizeSduiProps()` pass.
- **SDUI Security & XSS Invariants:** `sanitizeSduiProps()` recursively strips prototype-pollution keys (`__proto__`, `constructor`, `prototype`), inline event attributes (`on*`), raw HTML sinks (`innerHTML`, `outerHTML`, `srcdoc`, `dangerouslySetInnerHTML`), and obfuscated `javascript:` / `vbscript:` / `data:text/html` URLs.
- **SDUI Offline & Error Behavior (`createSduiLayoutClient`):** Fresh cache returns `source: 'cache-swr'` (`stale: false`); expired cache returns cached layout immediately (`stale: true`) alongside `revalidationPromise`; HTTP `304` refreshes TTL (`source: 'not-modified'`); HTTP `>= 400`, malformed JSON, or network throws never reject—they degrade cleanly to persisted cache (`source: 'cache-fallback'`) or `staticFallbackDocument` (`source: 'static-fallback'`).

---

## Where to Go Next

- **Status:** You have the full Telemetry, Consent, Web, and SDUI contracts for `@openwebclient/core`.
- **Next Logical Steps:** [**← `@openwebclient/core` README**](../README.md) &nbsp;·&nbsp; [**`@openwebclient/platform` →**](../../platform/README.md) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../../README.md)
