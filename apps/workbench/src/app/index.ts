export { bootWorkbench } from './app.ts';
export {
  mountPlayerInSlot,
  queryWorkbenchElements,
  unmountPlayerFromSlot,
  type WorkbenchDomElements,
} from './appElements.ts';
export { renderWorkbenchState, type WorkbenchRenderContext } from './appRender.ts';
export { bindWorkbenchEvents, type BindWorkbenchEventsOptions } from './controllers/index.ts';
export {
  applyWorkbenchDisplayLayout,
  createWorkbenchDisplayBridge,
  resolveSideNavBinding,
  WORKBENCH_LAYOUT_MODE_OPTIONS,
  type WorkbenchDisplayBridge,
} from './displayMatrixBridge.ts';
export {
  GUIDED_TOUR_STEPS,
  GUIDED_TOUR_STORAGE_KEY,
  mountGuidedTourBar,
  type GuidedTourBarOptions,
  type GuidedTourController,
  type GuidedTourStepId,
} from './guidedTourBar.ts';
export {
  mountRolePerspectiveSwitcher,
  ROLE_PERSPECTIVES,
  type RolePerspectiveController,
  type RolePerspectiveEntry,
  type RolePerspectiveId,
  type RolePerspectiveMetric,
  type RolePerspectiveSwitcherOptions,
} from './rolePerspectivePanel.ts';
export {
  resolveMatchedWorkbenchRoute,
  resolveWorkbenchNavPath,
  resolveWorkbenchRoute,
  WORKBENCH_NAV_ITEMS,
  WORKBENCH_ROUTES,
  type WorkbenchNavItem,
  type WorkbenchRouteDefinition,
  type WorkbenchRouteMatch,
} from './routes.ts';
export { bindWorkbenchThemeToggle, initWorkbenchTheme } from './themeBridge.ts';
export { createWorkbenchActions, type WorkbenchActionDeps, type WorkbenchActions } from './workbenchActions.ts';
export { syncWorkbenchSideNav } from './workbenchNavRender.ts';
export { initWorkbenchTourAndRole } from './workbenchTourAndRole.ts';
