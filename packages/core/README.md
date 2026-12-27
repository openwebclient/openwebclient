<div align="center">

# `@openwebclient/core`

**EventBus, reactive signals/store, router, i18n, error manager, consent, telemetry, PWA SW generator, SSR & WCAG audit.**

![Version](https://img.shields.io/badge/version-0.1.12-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**⚡ Reactive Store & Signals →**](#reactive-store--signals-suite) &nbsp;·&nbsp; [**📋 Core Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🧩 SDUI & Telemetry Docs →**](./docs/sdui-and-telemetry.md) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md)

</div>

---

**Problem Solved:** Browser, Smart TV, and game-console apps often pull in heavy framework runtimes just to get state management, routing, localization, privacy consent, and bounded telemetry. `@openwebclient/core` provides zero-framework, strictly typed primitives with explicit ring-buffer caps, privacy-gated sinks, and deterministic teardown.

- **Package Directory:** `packages/core/`
- **Dependencies:** `@build-once-spa/runtime-base-path`

## Install

```bash
npm install @openwebclient/core
```

## Package & Subpath Exports

Per [`package.json`](./package.json), the root entrypoint `@openwebclient/core` ([`src/index.ts`](./src/index.ts)) exports `EventBus`, `createPluginRegistry`, the **Reactive Store & Signals Suite** (`createReactiveStore`, `createSignal`, `createComputed`, `BUILT_IN_REDUCERS`, `createDefaultClientState`, `ClientState`, `CreateReactiveStoreOptions`), `createClientRouter`, `createI18n`, `createErrorManager`, `createFeatureFlags`, `createExperimentEngine`, `createTelemetryPipeline`, `createOpsSignalsClient`, `createConsentManager`, `createViewportReclaimer`, `createLogger`, web/SSR/PWA/theme utilities, and SDUI.

Defined subpath exports in [`package.json`](./package.json):

- `@openwebclient/core/consent` — CMP / TCF v2.2 & CCPA consent manager ([`src/consentManager.ts`](./src/consentManager.ts))
- `@openwebclient/core/telemetry` — Telemetry re-exports ([`src/telemetry/index.ts`](./src/telemetry/index.ts))
- `@openwebclient/core/signals` — Operational telemetry collector `createOpsSignalsClient` ([`src/telemetry/opsSignals/index.ts`](./src/telemetry/opsSignals/index.ts)) — **not** reactive state signals
- `@openwebclient/core/memory` — Viewport memory reclamation ([`src/memory/createViewportReclaimer.ts`](./src/memory/createViewportReclaimer.ts))
- `@openwebclient/core/ssr` / `@openwebclient/core/pwa` — Declared in `package.json`; in source, SSR and PWA helpers live under [`src/web/`](./src/web/index.ts) and are exported from `@openwebclient/core`
- `@openwebclient/core/i18n` — Runtime localization ([`src/i18n.ts`](./src/i18n.ts))
- `@openwebclient/core/router` — Client router, deep links & page state ([`src/router/index.ts`](./src/router/index.ts))
- `@openwebclient/core/sdui` — Server-Driven UI layout engine ([`src/sdui/index.ts`](./src/sdui/index.ts))

> **Important (`./signals` vs. `./store`):** There is **no** `@openwebclient/core/store` subpath export in [`package.json`](./package.json), and `@openwebclient/core/signals` exports `createOpsSignalsClient` rather than `createSignal`. Always import `createSignal`, `createComputed`, `createReactiveStore`, `BUILT_IN_REDUCERS`, `createDefaultClientState`, and `ClientState` from the root `@openwebclient/core` package.

---

## Reactive Store & Signals Suite

Source modules: [`src/store/index.ts`](./src/store/index.ts) · [`src/store/signals.ts`](./src/store/signals.ts) · [`src/store/createReactiveStore.ts`](./src/store/createReactiveStore.ts) · [`src/store/defaultState.ts`](./src/store/defaultState.ts) · [`src/store/clientState.ts`](./src/store/clientState.ts) · [`src/types.ts`](./src/types.ts)

### Signals & Derived Computeds (`src/store/signals.ts`)

| Export | Signature | Behavior & Defaults |
| :--- | :--- | :--- |
| `createSignal<T>` | `(initialValue: T) => Signal<T>` | Returns a frozen `{ get, set, subscribe }` container. `set(next \| prev => next)` short-circuits via `Object.is(resolved, value)` so equal writes emit nothing. `subscribe(listener, { immediate = false })` defaults to non-immediate and returns `Unsubscribe`. |
| `createComputed<T>` | `(sources: ReadonlyArray<Signal<unknown>>, computeFn: (...values: unknown[]) => T) => ComputedSignal<T>` | Computes initial state synchronously from `sources.map(s => s.get())`, subscribes to every source signal, deduplicates outputs via `createSignal` (`Object.is`), and exposes `get()`, `subscribe()`, and `dispose()` to unsubscribe all sources. |

### `createReactiveStore` (`src/store/createReactiveStore.ts`)

`createReactiveStore<TState extends Record<string, unknown> = ClientState>(options?: CreateReactiveStoreOptions<TState>): ReactiveStore<TState>`

- **Options (`CreateReactiveStoreOptions<TState>`, all optional, defaults to `{}`):**
  - `initialState`: defaults to `createDefaultClientState()` and is deep-cloned with `structuredClone(initialState)` at creation time.
  - `reducers`: `Record<string, StoreReducer<TState>>`, defaults to `{}`.
  - `eventBus`: `EventBus | null`, defaults to `null`. When provided, every `dispatch()` emits `store:${action.type}` with `{ action, state: nextState }`.
- **Methods (returned on a frozen `ReactiveStore<TState>`):**
  - `getState(): TState` — returns the current state snapshot from the backing signal.
  - `dispatch(actionOrType: string | StoreAction, payload?: unknown): TState` — accepts `'ACTION'` + optional `payload`, or `{ type, payload }`. Throws `Error('Action must include a string "type".')` if `action.type` is missing or not a string.
  - `select<TSelected>(selectorFn: (state: TState) => TSelected, listener: SignalListener<TSelected>, { immediate = true } = {}): Unsubscribe` — invokes `listener(initial, undefined)` immediately by default (`immediate: true`), then notifies `(selected, prev)` only when `!Object.is(selected, lastSelected)`.
  - `subscribe` — forwards directly to the backing `Signal<TState>['subscribe']` (`{ immediate = false }`).
- **Reducer Resolution Precedence:** `reducers[action.type]` (custom override) → `BUILT_IN_REDUCERS[action.type]` → identity (`prevState`).

### `createDefaultClientState()` & `ClientState` (`src/store/clientState.ts`, `src/store/defaultState.ts`)

| Slice | Type | Default (`createDefaultClientState()`) |
| :--- | :--- | :--- |
| `route` | `{ path: string; params: Record<string, string>; query: Record<string, string> }` | `{ path: '/', params: {}, query: {} }` |
| `session` | `{ authenticated: boolean; userId: string \| null; accountPlan: string; expired: boolean; user?; token? }` | `{ authenticated: false, userId: null, accountPlan: 'free', expired: false }` |
| `profiles` | `{ items: Array<Record<string, unknown>>; activeProfileId: string \| null }` | `{ items: [], activeProfileId: null }` |
| `catalog` | `{ hero, rails, selectedItem, searchResults, query, currentEpisode? }` | `{ hero: null, rails: [], selectedItem: null, searchResults: [], query: '' }` |
| `watchlist` | `Array<{ id: string; [key: string]: unknown }>` | `[]` |
| `watchHistory` | `Array<{ id: string; updatedAt?: number; [key: string]: unknown }>` | `[]` |
| `playhead` | `{ itemId: string \| null; positionSec: number; durationSec: number; state: string }` | `{ itemId: null, positionSec: 0, durationSec: 0, state: 'idle' }` |
| `upNext` | `{ item: Record<string, unknown> \| null; countdownSec: number; visible: boolean }` | `{ item: null, countdownSec: 0, visible: false }` |
| `settings` | `{ appLanguage, audioLanguage, subtitleLanguage, closedCaptions, matureContentEnabled, autoplayNext, textDirection, [key: string]: unknown }` | `{ appLanguage: 'en-US', audioLanguage: 'en-US', subtitleLanguage: 'off', closedCaptions: false, matureContentEnabled: false, autoplayNext: true, textDirection: 'ltr' }` |
| `notifications` | `Array<{ id: string; [key: string]: unknown }>` | `[]` |
| `activePanel` / `activeError` | `string \| null` / `Record<string, unknown> \| null` | `null` / `null` |
| `featureFlags` | `Record<string, unknown>` | `{}` |

### `BUILT_IN_REDUCERS` (`src/store/defaultState.ts`)

| Action `type` | Payload | Transition |
| :--- | :--- | :--- |
| `STATE/PATCH` | `Record<string, unknown>` | Shallow-merges onto root `ClientState` (no-op if non-object). |
| `AUTH/SET_SESSION` | `{ authenticated?, status?, userId?, user?, token?, expired? }` | Updates `authenticated` (bool or `status === 'authenticated'`), `userId`, `user`, `token`, `expired: Boolean(expired)`. |
| `WATCHLIST/TOGGLE` | `{ id: string, ... }` | Removes matching `id` if present, else prepends item (requires string `id`). |
| `HISTORY/RECORD` | `{ id: string, ... }` | Deduplicates `id`, stamps `updatedAt: Date.now()`, prepends, caps at `50` entries. |
| `HISTORY/CLEAR` | *(ignored)* | Resets `watchHistory` to `[]`. |
| `SETTINGS/UPDATE` | `Record<string, unknown>` | Shallow-merges patch into `settings` (no-op if non-object). |
| `PROFILE/SELECT` | `string \| unknown` | Sets `profiles.activeProfileId` to string payload, else `null`. |
| `NOTIFICATION/PUSH` | `Record<string, unknown>` | Assigns `id: n-${Date.now()}-${rand}` (overridable via payload) and appends. |
| `NOTIFICATION/DISMISS` | `unknown` (`id`) | Filters out entries where `n.id === payload`. |
| `PLAYHEAD/UPDATE` | `Record<string, unknown>` | Shallow-merges patch into `playhead` (no-op if non-object). |
| `ERROR/SET` | `Record<string, unknown> \| null` | Sets `activeError` to object payload or `null`. |
| `FLAGS/SET` | `Record<string, unknown>` | Shallow-merges patch into `featureFlags` (no-op if non-object). |

---

## Configuration & Data Contracts

> **Key Terms:** **EventBus** = in-memory pub/sub channel · **BEX (`BEX-*`)** = Business Restriction Exception codes separating policy gates from crashes · **CMP / TCF v2.2** = Consent Management Platform standards · **Ring Buffer** = fixed-capacity queue evicting oldest entries to bound TV RAM.

### Runtime Primitives (`EventBus`, `FeatureFlags`, `I18n`, `ReactiveStore`, `ClientRouter`, `Logger`)

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `CreateEventBusOptions` | `maxHistory` | `number` | `100` | Bounded FIFO diagnostic history retained for DevTools/tests; `emit()` throws if event `type` is empty. |
| `CreateFeatureFlagsOptions` | `defaults` | `Record<string, unknown>` | `{}` | Lowest-precedence baseline flags. |
| `CreateFeatureFlagsOptions` | `platformOverrides` | `Record<string, unknown>` | `{}` | Platform-specific overrides merged over `defaults`. |
| `CreateFeatureFlagsOptions` | `runtimeOverrides` | `Record<string, unknown>` | `{}` | Highest-precedence initial overrides merged over `platformOverrides`. |
| `CreateFeatureFlagsOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `flags:updated` when `setOverride()` mutates a flag. |
| `CreateI18nOptions` | `locale` | `string` | `'en-US'` | Active BCP-47 locale; base codes `ar`, `he`, `fa`, `ur` resolve to `dir: 'rtl'`. |
| `CreateI18nOptions` | `dictionaries` | `LocaleCatalog` | `DEFAULT_LOCALES` | Merged over built-in `DEFAULT_LOCALES` (`{ ...DEFAULT_LOCALES, ...dictionaries }`). |
| `CreateI18nOptions` | `eventBus` | `EventBus \| null` | `null` | Emits locale change notifications on `setLocale()`. |
| `CreateReactiveStoreOptions<TState>` | `initialState` | `TState` | `createDefaultClientState()` | Deep-cloned via `structuredClone()` on init; read via `select()`/`getState()`. |
| `CreateReactiveStoreOptions<TState>` | `reducers` | `Record<string, StoreReducer<TState>>` | `{}` | Custom action handlers keyed by action `type`; override matching `BUILT_IN_REDUCERS`. |
| `CreateReactiveStoreOptions<TState>` | `eventBus` | `EventBus \| null` | `null` | Emits `store:<action.type>` after every `dispatch()`. |
| `CreateClientRouterOptions` | `routes` | `ReadonlyArray<RouteDefinition>` | `[]` | Ordered route table matched against subpath-stripped pathname or hash (packaged apps). |
| `CreateClientRouterOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `router:change` on navigation and `resolveCurrent()`. |
| `CreateClientRouterOptions` | `runtimeGlobal` | `ResolveBasePathOptions['runtimeGlobal'] & RuntimeWindowLike` | `window` (if defined) | Injected global/window for SSR or tests; determines `basePath` and packaged-app hash routing. |
| `CreateClientRouterOptions` | `mountPatterns` | `ResolveBasePathOptions['mountPatterns']` | `undefined` | Forwarded to `@build-once-spa/runtime-base-path` for multi-environment subpath detection. |
| `createLogger(options)` | `scope` | `string` | `'openclient'` | Scope prefix (`child(sub)` produces `${scope}:${sub}`). |
| `createLogger(options)` | `minLevel` | `'debug' \| 'info' \| 'warn' \| 'error'` | `'info'` | Entries below `minLevel` rank (`10/20/30/40`) are dropped. |
| `createLogger(options)` | `sinks` | `ReadonlyArray<LogSink>` | `[]` | Fan-out sinks; throwing sinks are caught and isolated from runtime flow. |
| `createLogger(options)` | `maxHistory` | `number` | `100` | Clamped to `>= 10`; bounded in-memory log ring buffer. |

### Telemetry, Consent, Web & SDUI Contracts

Full data contract tables for `TelemetryPipeline`, `OpsSignals`, `ViewportReclaimer`, `ConsentManager`, `PersistedStorage`, `PwaManager`, `SsrDocument`, `ThemeManager`, `ExperimentEngine`, and `@openwebclient/core/sdui` (including SDUI precedence, XSS sanitization, offline fallbacks, and ROI delta) live in **[SDUI, Telemetry, Consent & Web Contracts →](./docs/sdui-and-telemetry.md)**.

### Resolution Precedence & Failure Modes

- **Feature Flag Precedence:** `setOverride()` runtime mutations > `runtimeOverrides` > `platformOverrides` > `defaults` > `fallback` argument.
- **Reducer Precedence (`createReactiveStore`):** Custom `reducers[action.type]` > `BUILT_IN_REDUCERS[action.type]` > identity (`prevState`). Dispatching an action without a string `type` throws `Error`.
- **Consent Precedence (`createConsentManager`):** `necessary` always resolves to `true`; `ccpaDoNotSell: true` unconditionally forces `canTrack('advertising') === false` regardless of category toggles or OneTrust `C0004`.
- **Error Classification (`createErrorManager` & `ClientError`):** Separates policy gates (`BusinessRestrictionErrorCodes`: `BEX-MATURED-CONTENT`, `BEX-PREMIUM-REQUIRED`, `BEX-PREMIUM-DUB-REQUIRED`, `BEX-GEO-LOCATION`, `BEX-COMING-SOON-CONTENT`, `BEX-UNAVAILABLE-CONTENT`, `BEX-STREAM-LIMIT-REACHED`, `BEX-OFFLINE-UNAVAILABLE`) with `shouldAlertTechnicalOps: false` from technical faults (`ERROR_CATEGORIES`, `ErrorCodesService`, numeric `AppErrorCodes`, route `ErrorPrefixes`).
- **Plugin Lifecycle Validation (`createPluginRegistry`):** Throws `TypeError` on missing object, blank `name`, non-function `install`, or non-function `destroy`; re-registering an existing plugin name cleanly unregisters the previous instance first.
- **PWA Unavailability:** When `navigator.serviceWorker` is absent, `register()` resolves to `{ registered: false, reason: 'SERVICE_WORKER_UNSUPPORTED' }` instead of throwing.

---

## Where to Go Next

You now have the core store, router, and runtime contracts for `@openwebclient/core`.

- **Deep Contracts:** [**Memory & Pressure Management →**](./docs/memory-management.md) · [**SDUI, Telemetry, Consent & Web Contracts →**](./docs/sdui-and-telemetry.md)
- **Next Layer:** [`@openwebclient/platform` →](../platform/README.md) (14-target `DeviceContext`, spatial/gamepad input, OEM billing) · [`@openwebclient/backend-contract` →](../backend-contract/README.md) (resilient HTTP client & DI backend contract)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/explanation/architecture.md) · [Visual Demo →](../../DEMO.md)
