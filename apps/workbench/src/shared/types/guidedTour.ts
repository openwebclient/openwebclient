import type { GuidedTourSnapshot } from '@openwebclient/ui-chrome';
import type { GuidedTourStepId } from '../enums.ts';

export type { GuidedTourStepId };

/** Imperative controller returned by the Guided Walkthrough bar mount. */
export interface GuidedTourController {
  completeStep(stepId: GuidedTourStepId): boolean;
  dismiss(): void;
  reopen(): void;
  getState(): GuidedTourSnapshot;
}
