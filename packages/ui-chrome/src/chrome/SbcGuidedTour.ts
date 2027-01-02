import { SBC_EVENTS } from '@openwebclient/ui-tokens';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { buildGuidedTourHtml, patchGuidedTourDom } from './guidedTourDom.ts';
import { CHROME_LABEL_KEY, resolveChromeCopy } from './chromeCopy.ts';
import { GUIDED_TOUR_DOM_ATTR } from './guidedTourEnums.ts';
import { readCompletedSteps, readDismissedFlag, writeCompletedSteps, writeDismissedFlag } from './tourStorage.ts';
import type { GuidedTourSnapshot, GuidedTourStep, GuidedTourStorageLike } from './types.ts';

/** Dedicated-slot static-flow Interactive Guided Walkthrough Custom Element (`<sbc-guided-tour>`). */
export class SbcGuidedTour extends BaseElement {
  private _steps: ReadonlyArray<GuidedTourStep> = [];
  private _completed = new Set<string>();
  private _storage: GuidedTourStorageLike | null = null;
  private _storageKey = 'openclient.guidedTourDismissed.v1';
  private _eyebrow = resolveChromeCopy(CHROME_LABEL_KEY.TOUR_EYEBROW);
  private _heading = resolveChromeCopy(CHROME_LABEL_KEY.TOUR_HEADING);
  private _dismissed = false;
  private _onStepAction: ((stepId: string) => void) | undefined = undefined;
  private _onDismiss: (() => void) | undefined = undefined;
  private _mountedSignature: string | null = null;

  get steps(): ReadonlyArray<GuidedTourStep> { return this._steps; }
  set steps(val: ReadonlyArray<GuidedTourStep>) { this._steps = Array.isArray(val) ? [...val] : []; this.render(); }
  get storageKey(): string { return this._storageKey; }
  set storageKey(val: string) { this._storageKey = String(val || ''); this._syncFromStorage(); this.render(); }
  get storage(): GuidedTourStorageLike | null { return this._storage; }
  set storage(val: GuidedTourStorageLike | null) { this._storage = val; this._syncFromStorage(); this.render(); }
  get eyebrow(): string { return this._eyebrow; }
  set eyebrow(val: string) { this._eyebrow = String(val || ''); this.render(); }
  get heading(): string { return this._heading; }
  set heading(val: string) { this._heading = String(val || ''); this.render(); }
  get onStepAction(): ((stepId: string) => void) | undefined { return this._onStepAction; }
  set onStepAction(fn: ((stepId: string) => void) | undefined) { this._onStepAction = fn; }
  get onDismiss(): (() => void) | undefined { return this._onDismiss; }
  set onDismiss(fn: (() => void) | undefined) { this._onDismiss = fn; }

  connectedCallback(): void {
    this._syncFromStorage();
    this.render();
  }

  override disconnectedCallback(): void {
    this._mountedSignature = null;
    super.disconnectedCallback();
  }

  private _syncFromStorage(): void {
    this._dismissed = readDismissedFlag(this._storage, this._storageKey);
    this._completed = readCompletedSteps(this._storage, this._storageKey);
  }

  /** Returns an immutable snapshot of dismissal and step completion progress. */
  getState(): GuidedTourSnapshot {
    const completedSteps = this._steps.filter((s) => this._completed.has(s.id)).map((s) => s.id);
    return Object.freeze({
      dismissed: this._dismissed,
      completedSteps: Object.freeze(completedSteps),
      completedCount: completedSteps.length,
      totalCount: this._steps.length,
      allDone: this._steps.length > 0 && completedSteps.length === this._steps.length,
    });
  }

  /** Marks a declarative quest step complete; returns `true` when state changed. */
  completeStep(stepId: string): boolean {
    if (!this._steps.some((s) => s.id === stepId) || this._completed.has(stepId)) return false;
    const wasAllDone = this.getState().allDone;
    this._completed.add(stepId);
    writeCompletedSteps(this._storage, this._storageKey, this._completed);
    this.render();

    const nextState = this.getState();
    if (!wasAllDone && nextState.allDone) {
      emitComponentEvent(this, SBC_EVENTS.TOUR_COMPLETE, {
        completedSteps: nextState.completedSteps,
        totalCount: nextState.totalCount,
      });
    }
    return true;
  }

  /** Collapses the dedicated tour slot to `0px` height and persists dismissal. */
  dismiss(): void {
    if (this._dismissed) return;
    this._dismissed = true;
    writeDismissedFlag(this._storage, this._storageKey, true);
    this.render();
    this._onDismiss?.();
    emitComponentEvent(this, SBC_EVENTS.TOUR_DISMISS, { dismissed: true });
  }

  /** Reopens a previously dismissed tour and clears persisted dismissal. */
  reopen(): void {
    if (!this._dismissed) return;
    this._dismissed = false;
    writeDismissedFlag(this._storage, this._storageKey, false);
    this.render();
  }

  render(): void {
    const state = this.getState();
    const shouldHide = state.dismissed || this._steps.length === 0;
    try { this.hidden = shouldHide; } catch (err) { if (!err) return; }
    this.setAttribute?.('data-tour-dismissed', state.dismissed ? 'true' : 'false');
    this.setAttribute?.('data-tour-complete', state.allDone ? 'true' : 'false');

    const root = ensureShadowRoot(this);
    if (!root || this._steps.length === 0) return;

    const domState = {
      steps: this._steps,
      completed: this._completed,
      eyebrow: this._eyebrow,
      heading: this._heading,
      progress: state.allDone
        ? `${state.totalCount}/${state.totalCount} Quests Complete — Ready to explore freely`
        : `${state.completedCount}/${state.totalCount} Completed · Auto-checks as you click`,
      dismissLabel: state.allDone ? resolveChromeCopy(CHROME_LABEL_KEY.TOUR_DISMISS_DONE) : resolveChromeCopy(CHROME_LABEL_KEY.TOUR_DISMISS),
      dismissAria: state.allDone ? resolveChromeCopy(CHROME_LABEL_KEY.TOUR_DISMISS_DONE_ARIA) : resolveChromeCopy(CHROME_LABEL_KEY.TOUR_DISMISS_ARIA),
    };

    const signature = this._steps.map((s) => s.id).join('\0');
    if (this._mountedSignature !== signature) {
      root.innerHTML = buildGuidedTourHtml(domState);
      this._mountedSignature = signature;
      this._bindEvents(root);
      return;
    }

    patchGuidedTourDom(root, domState);
  }

  private _bindEvents(root: ShadowRoot): void {
    root.querySelectorAll('button[data-tour-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.hasAttribute(GUIDED_TOUR_DOM_ATTR.DISABLED) || btn.getAttribute(GUIDED_TOUR_DOM_ATTR.ARIA_DISABLED) === 'true') return;
        const action = btn.getAttribute('data-tour-action') || '';
        if (action === 'dismiss') this.dismiss();
        else if (action) { this._onStepAction?.(action); emitComponentEvent(this, SBC_EVENTS.TOUR_STEP, { stepId: action }); }
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-guided-tour': SbcGuidedTour;
  }
}
