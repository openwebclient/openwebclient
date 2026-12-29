export { bootWorkbench } from './app/app.ts';
export {
  GUIDED_TOUR_STEPS,
  GUIDED_TOUR_STORAGE_KEY,
  mountGuidedTourBar,
  type GuidedTourBarOptions,
  type GuidedTourController,
  type GuidedTourStepId,
} from './app/guidedTourBar.ts';
export {
  mountRolePerspectiveSwitcher,
  ROLE_PERSPECTIVES,
  type RolePerspectiveController,
  type RolePerspectiveEntry,
  type RolePerspectiveId,
  type RolePerspectiveMetric,
} from './app/rolePerspectivePanel.ts';
export {
  resolveMatchedWorkbenchRoute,
  resolveWorkbenchNavPath,
  resolveWorkbenchRoute,
  WORKBENCH_NAV_ITEMS,
  WORKBENCH_ROUTES,
  type WorkbenchNavItem,
  type WorkbenchRouteDefinition,
  type WorkbenchRouteMatch,
} from './app/routes.ts';
export { loadWorkbenchBackendSnapshot } from './features/catalog/api/backendBridge.ts';
export {
  buildWorkbenchLoadItems,
  SAMPLE_ITEMS,
  WORKBENCH_DEMO_STREAM,
} from './features/catalog/index.ts';
export type {
  WorkbenchBackendSnapshot,
  WorkbenchSampleItem,
  WorkbenchViewId,
  WorkbenchViewRenderContext,
  WorkbenchViewRenderer,
} from './shared/index.ts';
export { WORKBENCH_GLOSSARY } from './shared/index.ts';
