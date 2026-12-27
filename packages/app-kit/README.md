# @openwebclient/app-kit

Subpath-lazy SPA application shell bridges, DevTools overlay + redacted debug facade, catalog mappers, player drawer/segment helpers, and zero-trust security-plane client (`#156`).

## Why It Exists

Consumer OpenClient SPAs (`apps/workbench`, media composers, Smart TV apps) share identical theme/Display Matrix bridges, DevTools/automation/debug wiring, browse/collection mappers, player segment/drawer helpers, and Security Plane HTTP clients. Grouping these behind clean subpath imports keeps initial boot bundles small (`sideEffects: false`) and TV component budgets isolated from app orchestration.

## Subpaths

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
