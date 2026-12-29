import type { SbcDevToolsOverlay, SbcGuidedTour, SbcLayoutInspector, SbcPersonaLens } from '@openwebclient/ui-chrome';
import type { SbcDownloadsPanel } from '@openwebclient/ui-catalog';
import type { SbcNotificationCenter, SbcSideNav } from '@openwebclient/ui-kit';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import type { WorkbenchDomElements } from '../shared/index.ts';

export type { WorkbenchDomElements } from '../shared/index.ts';

const byId = <T extends HTMLElement>(id: string): T | null => {
  const holder: object = { el: document.getElementById(id) };
  return Reflect.get(holder, 'el');
};

/** Ensures `<sbc-video-player>` is mounted inside `slot`, creating it once if needed. */
export const mountPlayerInSlot = (slot: HTMLElement | null, current: SbcVideoPlayer | null): SbcVideoPlayer | null => {
  if (!slot) return null;
  if (current && slot.contains(current)) return current;
  slot.innerHTML = '';
  const holder: object = { p: document.createElement('sbc-video-player') };
  const created: SbcVideoPlayer = Reflect.get(holder, 'p');

  created.id = 'player';
  slot.appendChild(created);
  return created;
};

/** Stops and removes any mounted `<sbc-video-player>` inside `slot`. */
export const unmountPlayerFromSlot = (slot: HTMLElement | null, current: SbcVideoPlayer | null): null => {
  if (current) { current.stop?.(); current.remove(); }
  if (slot) slot.innerHTML = '';
  return null;
};

/** Queries persistent Workbench shell elements outside the dynamic `#openclient-view-host`. */
export const queryWorkbenchElements = (): WorkbenchDomElements => ({
  shellEl: document.querySelector<HTMLElement>('.sbc-shell, .shell'),
  mainEl: byId<HTMLElement>('main-content'),
  viewHostEl: byId<HTMLElement>('openclient-view-host'),
  navEl: byId<SbcSideNav>('nav'),
  notifEl: byId<SbcNotificationCenter>('notifications'),
  devToolsEl: byId<SbcDevToolsOverlay>('devtools-overlay'),
  layoutInspectorEl: byId<SbcLayoutInspector>('layout-inspector'),
  rolePanelEl: byId<SbcPersonaLens>('role-perspective-panel'),
  guidedTourEl: byId<SbcGuidedTour>('guided-tour-bar'),
  diagEl: byId<HTMLElement>('diagnostics'),
  actionStatusEl: byId<HTMLElement>('action-feedback'),
  downloadsSlotEl: byId<HTMLElement>('downloads-slot'),
  downloadsPanelEl: byId<SbcDownloadsPanel>('downloads-panel'),
  deviceCapEl: byId<HTMLElement>('device-capability-summary'),
  backendCapEl: byId<HTMLElement>('backend-capability-summary'),
});
