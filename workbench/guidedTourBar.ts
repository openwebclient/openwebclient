import type {
  GuidedTourSnapshot,
  GuidedTourStep,
  GuidedTourStorageLike,
  SbcGuidedTour,
} from '../src/index.ts';

export type { GuidedTourSnapshot, GuidedTourStep, GuidedTourStorageLike };

/** Stable identifier for each quest step in the Workbench Guided Walkthrough. */
export type GuidedTourStepId = 'player' | 'layout' | 'role';

/** Options accepted by `mountGuidedTourBar`. */
export interface GuidedTourBarOptions {
  readonly storage?: GuidedTourStorageLike | null;
  readonly storageKey?: string;
  readonly onStepAction?: (stepId: GuidedTourStepId) => void;
  readonly onDismiss?: () => void;
}

/** Imperative controller returned by `mountGuidedTourBar`. */
export interface GuidedTourController {
  completeStep(stepId: GuidedTourStepId): boolean;
  dismiss(): void;
  reopen(): void;
  getState(): GuidedTourSnapshot;
}

/** Default session storage key for persisting Guided Tour dismissal. */
export const GUIDED_TOUR_STORAGE_KEY = 'openclient.workbench.guidedTourDismissed.v1';

/** Set-Theory-Game-style 3-step Interactive Guided Walkthrough quests (RFC-005 Section 2.5). */
export const GUIDED_TOUR_STEPS: ReadonlyArray<GuidedTourStep> = Object.freeze([
  Object.freeze({
    id: 'player',
    stepNumber: 1,
    title: 'Try the Cinema Player',
    why: 'Watch adaptive DASH/HLS playback with live captions run in pure browser Web Components — zero React or Vue.',
    ctaLabel: 'Open Player',
  }),
  Object.freeze({
    id: 'layout',
    stepNumber: 2,
    title: "Open the Layout Inspector (Shift+D or 'Inspect Layout') and test Mobile or Smart TV",
    why: 'See one codebase reshape live into touch Mobile or 10ft Smart TV D-pad mode with zero reload.',
    ctaLabel: 'Inspect Layout',
  }),
  Object.freeze({
    id: 'role',
    stepNumber: 3,
    title: 'Switch your Role Perspective (Product Designer → Researcher)',
    why: 'Compare verified savings, Smart TV memory budgets, and formal invariants across all 6 stakeholder roles.',
    ctaLabel: 'Explore Roles',
  }),
]);

const VALID_STEP_IDS: ReadonlySet<string> = new Set(GUIDED_TOUR_STEPS.map((s) => s.id));

function isGuidedTourStepId(value: string): value is GuidedTourStepId {
  return VALID_STEP_IDS.has(value);
}

/** Binds the canonical `<sbc-guided-tour>` element to Workbench quests and callbacks. */
export function mountGuidedTourBar(
  tourEl: SbcGuidedTour | null,
  options: GuidedTourBarOptions = {},
): GuidedTourController {
  if (tourEl) {
    tourEl.storageKey = options.storageKey ?? GUIDED_TOUR_STORAGE_KEY;
    tourEl.storage = options.storage ?? null;
    tourEl.onStepAction = (id) => {
      if (isGuidedTourStepId(id)) options.onStepAction?.(id);
    };
    tourEl.onDismiss = options.onDismiss;
    tourEl.steps = GUIDED_TOUR_STEPS;
  }

  return {
    completeStep: (stepId) => (tourEl ? tourEl.completeStep(stepId) : false),
    dismiss: () => { tourEl?.dismiss(); },
    reopen: () => { tourEl?.reopen(); },
    getState: () =>
      tourEl
        ? tourEl.getState()
        : Object.freeze({
            dismissed: false,
            completedSteps: Object.freeze([]),
            completedCount: 0,
            totalCount: GUIDED_TOUR_STEPS.length,
            allDone: false,
          }),
  };
}
