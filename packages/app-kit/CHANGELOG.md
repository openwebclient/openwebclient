# @openwebclient/app-kit

## 0.5.7

### Patch Changes

- 860ae97: Preserve `seriesId`/`seasonId`/`seriesName`/`seasonName` on `MediaItem`, disable unintended subtitle burn-in on Jellyfin `PlaybackInfo`, parallelize skip-segment fetching, and strip `audio-`/`sub-` prefixes in `parseStreamIndex`.
- Updated dependencies [2e26fee]
- Updated dependencies [860ae97]
- Updated dependencies [d4c02ec]
  - @openwebclient/ui-kit@0.2.4
  - @openwebclient/ui-tokens@0.3.2
  - @openwebclient/data-types@0.3.5
  - @openwebclient/backend-jellyfin@0.2.6

## 0.5.6

### Patch Changes

- e75c666: Hoist shared gate/core route paths (`CORE_GATE_ROUTE_PATH`) and HTTP URL regex helpers into `@openwebclient/data-types`, couple unlinked error-code families (`ClientEnvConfigErrorCode`, `MEDIA_ERROR_CODE`, `APP_KIT_ERROR_CODE`, `DRM_ERROR_CODES`, `GatewayRouteErrorCode`, `ServerProbeErrorCode`) to exhaustive descriptor registries, and deduplicate repeated regexes across `app-kit`, `media-parsers`, `media-core`, and `backend-jellyfin`.
- Updated dependencies [e75c666]
  - @openwebclient/data-types@0.3.4
  - @openwebclient/core@0.1.21
  - @openwebclient/client-env-config@0.1.7
  - @openwebclient/middleware@0.1.7
  - @openwebclient/backend-jellyfin@0.2.5

## 0.5.5

### Patch Changes

- 1aaaf17: Hoist `COMPLIANCE_GATE_KIND` into `@openwebclient/data-types`, convert bare string map keys to computed `[ENUM.KEY]` property keys across routing/account/workbench, and extract `@openwebclient/ui-chrome` inline UI copy into frozen `*_LABEL_KEY` catalogs with unit tests.
- Updated dependencies [6fbe455]
- Updated dependencies [1aaaf17]
- Updated dependencies [4e13dc4]
  - @openwebclient/core@0.1.20
  - @openwebclient/data-types@0.3.3
  - @openwebclient/ui-chrome@0.3.3

## 0.5.4

### Patch Changes

- b3117b0: Convert `MediaAppBootOptions` to an interface extending `SpaBootPassthroughOptions`, group fields with phase-tagged JSDoc, apply `NoInfer<TEnv>` on consumer callbacks, and add a minimal `@example` JSDoc block to `createMediaAppBoot`.

## 0.5.3

### Patch Changes

- afc6b84: Extract residual closed-world enum-objects (`PlayItemSource`, `DownloadItemSource`, `CatalogCategoryId`), typed watcher/SyncPlay event registries, and `SbcAuthGate` UI copy into `accountCopy.ts`.
- Updated dependencies [afc6b84]
  - @openwebclient/data-types@0.3.1
  - @openwebclient/backend-jellyfin@0.2.3

## 0.5.2

### Patch Changes

- 9ade53e: Centralize Phase-4 canonical reader/layout defaults (`READER_DEFAULTS`, `LAYOUT_DEFAULTS`) and typed route/navigation UI copy catalogs (`routeLabels.ts`, `navCopy.ts`).
- Updated dependencies [9ade53e]
  - @openwebclient/ui-chrome@0.3.2
  - @openwebclient/ui-kit@0.2.3

## 0.5.1

### Patch Changes

- 32629ab: Lift repeated L0 discriminants (`CAPTION_TRACK_MODE`, `PLAYER_SKIP_MODE`, `PLAYER_QUALITY_CEILING`, `CATALOG_STREAM_FORMAT`, `TRACK_TOGGLE_MODE`, and `THEME_POLARITY`) into frozen enums with runtime `is*` guards across `ui-player` and `app-kit`.
- Updated dependencies [992b9bb]
  - @openwebclient/middleware@0.1.5
  - @openwebclient/ui-kit@0.2.2

## 0.5.0

### Minor Changes

- f35a880: Breaking `0.x` untangle of `@openwebclient/app-kit` boot pipeline and 1-hop routing (`#410`):
  
  - Extract DOM-free `createPlatformRuntime` owning `deviceContext`, `inputManager`, modality DOM listeners, `switchDeviceTarget()`, and `dispose()`.
  - Consolidate `createOpenClientApp`, `createMediaBootPreset`, and `createMediaSpaBootPipeline` into a single `createMediaAppBoot` with DOM-free `services()`, single `getShellElements()` lookup in `mount()`, `spatialNav` moved to `mounted`, and opt-in `createTelemetry`.
  - Unify `mountOpenClientShell` and `routePrefetch` onto a single 1-hop `BoundRoute[]` table (`bindRouteLoaders`) and remove the 4 `@deprecated` exports (`CORE_APP_ROUTES`, `ALL_APP_ROUTES`, `APP_ROUTE_MANIFEST`, `VIEW_COMPONENT_GROUPS`).
  - Enforce `RFC-005 §4.7` atomic post-`await` shell attribute commits (`data-active-view`, `data-layout-variant`, `data-panel`) in `mountOpenClientShell`.
- 188b91f: Export `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` from `@openwebclient/app-kit/player` and `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` from `@openwebclient/data-types`.
- 2661d9a: Lift `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` into `@openwebclient/data-types` (re-exported from `@openwebclient/backend-jellyfin`) and lift `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` into `@openwebclient/app-kit/player`.

### Patch Changes

- 7597369: Replace naked string-literal routing unions with frozen `Object.freeze` enum objects and runtime guards (`ROUTE_TIER`/`isRouteTier`, `ROUTE_LAYOUT_VARIANT`/`isRouteLayoutVariant`, `ROUTE_MOUNT_POLICY`/`isRouteMountPolicy`, `COMPONENT_GROUP_ID`/`isComponentGroupId`), add structured `sunset: 1.0.0` metadata to deprecated routing exports, and migrate `apps/workbench/src/app/routes.ts` to 1-hop `compileRoutes` + `bindRouteLoaders`.
- Updated dependencies [188b91f]
- Updated dependencies [9412afe]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
- Updated dependencies [5cd53c6]
- Updated dependencies [d1dc678]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/ui-tokens@0.3.1
  - @openwebclient/ui-kit@0.2.1
  - @openwebclient/ui-chrome@0.3.1
  - @openwebclient/backend-jellyfin@0.2.1
  - @openwebclient/primitives@0.3.0
  - @openwebclient/core@0.1.18
  - @openwebclient/platform@0.1.16
  - @openwebclient/client-env-config@0.1.6
