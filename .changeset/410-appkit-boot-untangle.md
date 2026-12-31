---
'@openwebclient/app-kit': minor
---

Breaking `0.x` untangle of `@openwebclient/app-kit` boot pipeline and 1-hop routing (`#410`):

- Extract DOM-free `createPlatformRuntime` owning `deviceContext`, `inputManager`, modality DOM listeners, `switchDeviceTarget()`, and `dispose()`.
- Consolidate `createOpenClientApp`, `createMediaBootPreset`, and `createMediaSpaBootPipeline` into a single `createMediaAppBoot` with DOM-free `services()`, single `getShellElements()` lookup in `mount()`, `spatialNav` moved to `mounted`, and opt-in `createTelemetry`.
- Unify `mountOpenClientShell` and `routePrefetch` onto a single 1-hop `BoundRoute[]` table (`bindRouteLoaders`) and remove the 4 `@deprecated` exports (`CORE_APP_ROUTES`, `ALL_APP_ROUTES`, `APP_ROUTE_MANIFEST`, `VIEW_COMPONENT_GROUPS`).
- Enforce `RFC-005 §4.7` atomic post-`await` shell attribute commits (`data-active-view`, `data-layout-variant`, `data-panel`) in `mountOpenClientShell`.
