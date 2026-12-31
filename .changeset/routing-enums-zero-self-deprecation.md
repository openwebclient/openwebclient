---
"@openwebclient/app-kit": patch
---

Replace naked string-literal routing unions with frozen `Object.freeze` enum objects and runtime guards (`ROUTE_TIER`/`isRouteTier`, `ROUTE_LAYOUT_VARIANT`/`isRouteLayoutVariant`, `ROUTE_MOUNT_POLICY`/`isRouteMountPolicy`, `COMPONENT_GROUP_ID`/`isComponentGroupId`), add structured `sunset: 1.0.0` metadata to deprecated routing exports, and migrate `apps/workbench/src/app/routes.ts` to 1-hop `compileRoutes` + `bindRouteLoaders`.
