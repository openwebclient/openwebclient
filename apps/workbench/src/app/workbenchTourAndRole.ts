import type { SbcGuidedTour, SbcLayoutInspector, SbcPersonaLens } from '@openwebclient/ui-chrome';
import { mountGuidedTourBar, type GuidedTourController } from './guidedTourBar.ts';

/** Wires the cold-start Guided Tour bar and Role Perspective panel in the workbench. */
export const initWorkbenchTourAndRole = (opts: {
  guidedTourEl: SbcGuidedTour | null;
  rolePanelEl: SbcPersonaLens | null;
  layoutInspectorEl: SbcLayoutInspector | null;
  onPlayFirstItem: () => void;
}): GuidedTourController => {
  const guidedTour = mountGuidedTourBar(opts.guidedTourEl, {
    storage: typeof window !== 'undefined' ? window.sessionStorage : null,
    onStepAction: (id) => {
      if (id === 'player') opts.onPlayFirstItem();
      else if (id === 'layout' && opts.layoutInspectorEl) opts.layoutInspectorEl.open = true;
      else if (id === 'role' && opts.rolePanelEl) {
        opts.rolePanelEl.expanded = true;
        opts.rolePanelEl.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        opts.rolePanelEl.focus?.();
      }
    },
  });
  void import('./rolePerspectivePanel.ts').then(({ mountRolePerspectiveSwitcher }) => {
    mountRolePerspectiveSwitcher(opts.rolePanelEl, { onSelectRole: () => { guidedTour.completeStep('role'); } });
  });
  return guidedTour;
};
