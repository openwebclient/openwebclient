# @openwebclient/app-kit

Subpath-lazy SPA application shell bridges, DevTools overlay + redacted debug facade, catalog mappers, player drawer/segment helpers, and zero-trust security-plane client (`#156`).

## Why It Exists

Consumer OpenClient SPAs (`apps/workbench`, media composers, Smart TV apps) share identical theme/Display Matrix bridges, DevTools/automation/debug wiring, browse/collection mappers, player segment/drawer helpers, and Security Plane HTTP clients. Grouping these behind clean subpath imports keeps initial boot bundles small (`sideEffects: false`) and TV component budgets isolated from app orchestration.

## Boot & Routing Architecture (`0.x` Untangle, `#410`)

Before `#410`, app boot mixed DOM queries (`getShellElements()`), mutable modality closures, hardcoded memory singletons, and 5 fragmented routing props across `createOpenClientApp`, `createMediaBootPreset`, and `createMediaSpaBootPipeline`.

```mermaid
flowchart LR
  subgraph Before["Before (#410)"]
    B1["createMediaSpaBootPipeline / createMediaBootPreset / createOpenClientApp"] --> B2["services(): mutable device/input + getShellElements() + spatialNav + memory singletons"]
    B2 --> B3["mount(): 2nd getShellElements() + 5 routing props + APP_ROUTE_MANIFEST"]
  end
  subgraph After["After (#410)"]
    A1["createMediaAppBoot"] --> A2["services() (100% DOM-free): createPlatformRuntime + router + opt-in createTelemetry"]
    A2 --> A3["mount() (single getShellElements()): spatialNav + mountOpenClientShell(BoundRoute[])"]
    A3 --> A4["Post-await applyView() (RFC-005 §4.7 atomic attribute commit)"]
  end
```

- **`createPlatformRuntime` (`./app`):** Owns `deviceContext`, `inputManager`, optional `bindInputModalityDom` listeners, `switchDeviceTarget()`, and `dispose()`.
- **`createMediaAppBoot` (`./app`):** Single consolidated boot pipeline with DOM-free `services()`, single `getShellElements()` lookup in `mount()`, `spatialNav` on `mounted`, and opt-in `createTelemetry`.
- **1-hop `BoundRoute[]` (`./routing`):** `bindRouteLoaders(compileRoutes(ALL_ROUTE_SLICES), registry, { ensureComponentsForView, areComponentsLoadedForView })` replaces `CORE_APP_ROUTES`, `ALL_APP_ROUTES`, `APP_ROUTE_MANIFEST`, and `VIEW_COMPONENT_GROUPS`.
- **Atomic `RFC-005 §4.7` route commits:** `mountOpenClientShell` mutates `data-active-view`, `data-layout-variant`, and `data-panel` only inside post-`await` `applyView()`.

## Subpaths

- **`./app`:** `createMediaAppBoot`, `createPlatformRuntime`, `mountOpenClientShell`, `createStandardComponentRegistry`, `createStandardShellEventBinder`
- **`./routing`:** `ALL_ROUTE_SLICES`, `CORE_ROUTE_SLICES`, `compileRoutes`, `bindRouteLoaders`, `createTieredViewRegistry`, `resolveAppRoute`, `resolveNavPath`
- **`./shell`:** `initOpenClientTheme`, `bindThemeToggle`, `createShellDisplayBridge`, `applyShellDisplayLayout`, `TV_BACK_KEY_CODES`, `createTvExitConfirmationGuard`, `bindAppVisibilityLifecycle`
- **`./devtools`:** `mountAppDevTools`, `bindAppDevToolsEvents`, `AppDevToolsContext`, `AppDevToolsHandle`
- **`./catalog`:** `CATALOG_GENRE_FILTERS`, `CATALOG_LOAD_TEST_SCALES`, `CATALOG_CATEGORY_LABELS`, `inferCatalogCategory`, `normalizeStreamFormat`, `readClosestDataAttr`, `buildCollectionDetailsPayload`, `formatCatalogDurationLabel`
- **`./player`:** `parsePlayerActionDetail`, `buildEpisodeDrawerSeasons`, `resolveTrickplayTile`, `normalizeMediaSegments`, `evaluateMediaSegmentSkip`
- **`./security`:** `BEX_ERROR_CODES`, `extractSecurityErrorCode`, `isReplayRevokedEnvelope`, `isTransientAuthStatus`, `mapBexUiGate`, `parseZeroTrustSession`, `mapPlaybackAuthorization`, `createSecurityPlaneClient`

## Quick Start

```ts
import { initOpenClientTheme, createShellDisplayBridge } from '@openwebclient/app-kit/shell';

initOpenClientTheme();
const devTools = await import('@openwebclient/app-kit/devtools');
```
