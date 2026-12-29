import type {
  SbcDevToolsOverlay,
  SbcDownloadsPanel,
  SbcGuidedTour,
  SbcLayoutInspector,
  SbcNotificationCenter,
  SbcPersonaLens,
  SbcSideNav,
} from '#src/index.js';

/** Typed registry of persistent Workbench shell DOM hosts outside the dynamic `#openclient-view-host`. */
export interface WorkbenchDomElements {
  shellEl: HTMLElement | null;
  mainEl: HTMLElement | null;
  viewHostEl: HTMLElement | null;
  navEl: SbcSideNav | null;
  notifEl: SbcNotificationCenter | null;
  devToolsEl: SbcDevToolsOverlay | null;
  layoutInspectorEl: SbcLayoutInspector | null;
  rolePanelEl: SbcPersonaLens | null;
  guidedTourEl: SbcGuidedTour | null;
  diagEl: HTMLElement | null;
  actionStatusEl: HTMLElement | null;
  downloadsSlotEl: HTMLElement | null;
  downloadsPanelEl: SbcDownloadsPanel | null;
  deviceCapEl: HTMLElement | null;
  backendCapEl: HTMLElement | null;
}
