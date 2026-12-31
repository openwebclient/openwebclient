import type { SbcDevToolsOverlay, SbcGuidedTour, SbcLayoutInspector, SbcPersonaLens } from '@openwebclient/ui-chrome';
import type { SbcDownloadsPanel } from '@openwebclient/ui-catalog';
import type { SbcNotificationCenter, SbcSideNav } from '@openwebclient/ui-kit';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import type { WorkbenchDomElements } from '../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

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
  const created = document.createElement(SBC_TAGS.VIDEO_PLAYER);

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
  navEl: byTagId<SbcSideNav>('nav', SBC_TAGS.SIDE_NAV),
  notifEl: byTagId<SbcNotificationCenter>('notifications', SBC_TAGS.NOTIFICATION_CENTER),
  devToolsEl: byTagId<SbcDevToolsOverlay>('devtools-overlay', SBC_TAGS.DEVTOOLS_OVERLAY),
  layoutInspectorEl: byTagId<SbcLayoutInspector>('layout-inspector', SBC_TAGS.LAYOUT_INSPECTOR),
  rolePanelEl: byTagId<SbcPersonaLens>('role-perspective-panel', SBC_TAGS.PERSONA_LENS),
  guidedTourEl: byTagId<SbcGuidedTour>('guided-tour-bar', SBC_TAGS.GUIDED_TOUR),
  diagEl: document.getElementById('diagnostics'),
  actionStatusEl: document.getElementById('action-feedback'),
  downloadsSlotEl: document.getElementById('downloads-slot'),
  downloadsPanelEl: byTagId<SbcDownloadsPanel>('downloads-panel', SBC_TAGS.DOWNLOADS_PANEL),
  deviceCapEl: document.getElementById('device-capability-summary'),
  backendCapEl: document.getElementById('backend-capability-summary'),
});
