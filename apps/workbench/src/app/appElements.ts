import type { SbcDevToolsOverlay, SbcGuidedTour, SbcLayoutInspector, SbcPersonaLens } from '@openwebclient/ui-chrome';
import type { SbcDownloadsPanel } from '@openwebclient/ui-catalog';
import type { SbcNotificationCenter, SbcSideNav } from '@openwebclient/ui-kit';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import type { WorkbenchDomElements } from '../shared/index.ts';

export type { WorkbenchDomElements } from '../shared/index.ts';

const isTaggedElement = <T extends HTMLElement>(el: HTMLElement | null, tag: string): el is T =>
  el !== null && typeof el.tagName === 'string' && el.tagName.toLowerCase() === tag;

const byTagId = <T extends HTMLElement>(id: string, tag: string): T | null => {
  const el = document.getElementById(id);
  return isTaggedElement<T>(el, tag) ? el : null;
};

/** Ensures `<sbc-video-player>` is mounted inside `slot`, creating it once if needed. */
export const mountPlayerInSlot = (slot: HTMLElement | null, current: SbcVideoPlayer | null): SbcVideoPlayer | null => {
  if (!slot) return null;
  if (current && slot.contains(current)) return current;
  slot.innerHTML = '';
  const created = document.createElement('sbc-video-player');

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
  mainEl: document.getElementById('main-content'),
  viewHostEl: document.getElementById('openclient-view-host'),
  navEl: byTagId<SbcSideNav>('nav', 'sbc-side-nav'),
  notifEl: byTagId<SbcNotificationCenter>('notifications', 'sbc-notification-center'),
  devToolsEl: byTagId<SbcDevToolsOverlay>('devtools-overlay', 'sbc-devtools-overlay'),
  layoutInspectorEl: byTagId<SbcLayoutInspector>('layout-inspector', 'sbc-layout-inspector'),
  rolePanelEl: byTagId<SbcPersonaLens>('role-perspective-panel', 'sbc-persona-lens'),
  guidedTourEl: byTagId<SbcGuidedTour>('guided-tour-bar', 'sbc-guided-tour'),
  diagEl: document.getElementById('diagnostics'),
  actionStatusEl: document.getElementById('action-feedback'),
  downloadsSlotEl: document.getElementById('downloads-slot'),
  downloadsPanelEl: byTagId<SbcDownloadsPanel>('downloads-panel', 'sbc-downloads-panel'),
  deviceCapEl: document.getElementById('device-capability-summary'),
  backendCapEl: document.getElementById('backend-capability-summary'),
});
