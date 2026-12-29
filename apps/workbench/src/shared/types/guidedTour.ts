import type { GuidedTourSnapshot } from '@openwebclient/ui-chrome';

/** Stable identifier for each quest step in the Workbench Guided Walkthrough. */
export type GuidedTourStepId = 'player' | 'layout' | 'role';

/** Imperative controller returned by the Guided Walkthrough bar mount. */
export interface GuidedTourController {
  completeStep(stepId: GuidedTourStepId): boolean;
  dismiss(): void;
  reopen(): void;
  getState(): GuidedTourSnapshot;
}
