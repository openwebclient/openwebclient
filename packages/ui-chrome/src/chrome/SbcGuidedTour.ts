import { SBC_BREAKPOINTS } from '@openwebclient/ui-tokens/constants';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import {
  readCompletedSteps,
  readDismissedFlag,
  writeCompletedSteps,
  writeDismissedFlag,
} from './tourStorage.ts';
import type { GuidedTourSnapshot, GuidedTourStep, GuidedTourStorageLike } from './types.ts';

const GUIDED_TOUR_STYLES = `:host{display:block;position:relative;width:100%;max-width:100%;box-sizing:border-box;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}:host([hidden]){display:none!important}.card{box-sizing:border-box;min-width:0;max-width:100%;padding:.75rem 1.1rem;border-radius:var(--sbc-radius-lg,14px);background:var(--sbc-surface-glass,rgba(16,19,27,.86));backdrop-filter:blur(14px);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));box-shadow:var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.07)),0 18px 44px rgba(0,0,0,.48);display:grid;gap:.6rem}.head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.55rem}.eyebrow{font-size:.68rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4)}.heading{margin:.1rem 0 0;font-size:1rem;font-weight:800;letter-spacing:-.02em;color:var(--sbc-text,#f5f7fa)}.controls{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem}.progress{font-size:.74rem;font-weight:700;color:var(--sbc-success,#16a34a);padding:.22rem .6rem;border-radius:999px;background:rgba(22,163,74,.12);border:1px solid rgba(22,163,74,.32);font-variant-numeric:tabular-nums}.dismiss,.cta{min-height:32px;padding:.26rem .72rem;border-radius:8px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:var(--sbc-surface-elevated,rgba(255,255,255,.06));color:var(--sbc-text,#f5f7fa);font:700 .76rem inherit;cursor:pointer}.dismiss{border-radius:999px}.dismiss:hover,.dismiss:focus-visible,.cta:hover,.cta:focus-visible{border-color:var(--sbc-border-accent,#fff);background:var(--sbc-surface-hover,rgba(255,255,255,.14));box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-accent,#fff));outline:none}.steps{list-style:none;margin:0;padding:0;min-width:0;max-width:100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.6rem}.step{display:flex;flex-direction:column;gap:.32rem;padding:.6rem .78rem;border-radius:11px;background:var(--sbc-surface-elevated,rgba(255,255,255,.03));border:1px solid var(--sbc-border,rgba(255,255,255,.08))}.step.is-done{background:rgba(22,163,74,.08);border-color:rgba(22,163,74,.38)}.step-top{display:flex;align-items:flex-start;gap:.5rem}.badge{flex:none;width:20px;height:20px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:800;background:var(--sbc-tint-hover,rgba(255,255,255,.12));color:var(--sbc-text,#f5f7fa)}.step.is-done .badge{background:var(--sbc-success,#16a34a);color:var(--sbc-on-primary,#fff)}.step-title{font-size:.84rem;line-height:1.3;color:var(--sbc-text,#f5f7fa)}.step-why{margin:0;font-size:.75rem;line-height:1.38;color:var(--sbc-text-secondary,#cbd2dc);flex:1}.cta{align-self:flex-start}.cta:disabled{cursor:default}.step.is-done .cta{background:rgba(22,163,74,.14);border-color:rgba(22,163,74,.42);color:var(--sbc-success,#16a34a)}@media (max-width:${SBC_BREAKPOINTS.COMPACT}px){.card{padding:.65rem .85rem;gap:.45rem}.heading{font-size:.92rem}.progress{font-size:.7rem;padding:.18rem .5rem}.steps{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(220px,84%);overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin;padding-bottom:.15rem}.step{scroll-snap-align:start;min-width:0;padding:.52rem .68rem;gap:.26rem}.step-why{font-size:.72rem;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}@media (forced-colors:active){.card,.step,.cta,.dismiss{border:1px solid CanvasText}}`;

/** Dedicated-slot static-flow Interactive Guided Walkthrough Custom Element (`<sbc-guided-tour>`). */
export class SbcGuidedTour extends BaseElement {
  private _steps: ReadonlyArray<GuidedTourStep> = [];
  private _completed = new Set<string>();
  private _storage: GuidedTourStorageLike | null = null;
  private _storageKey = 'openclient.guidedTourDismissed.v1';
  private _eyebrow = 'Interactive Guided Walkthrough';
  private _heading = 'Try OpenClient in 30 Seconds';
  private _dismissed = false;
  private _onStepAction: ((stepId: string) => void) | undefined = undefined;
  private _onDismiss: (() => void) | undefined = undefined;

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
      emitComponentEvent(this, 'sbc-tour-complete', {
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
    emitComponentEvent(this, 'sbc-tour-dismiss', { dismissed: true });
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
    try { this.hidden = state.dismissed; } catch (err) { if (!err) return; }
    this.setAttribute?.('data-tour-dismissed', state.dismissed ? 'true' : 'false');
    this.setAttribute?.('data-tour-complete', state.allDone ? 'true' : 'false');

    const root = ensureShadowRoot(this);
    if (!root) return;
    if (state.dismissed) { root.innerHTML = `<style>${GUIDED_TOUR_STYLES}</style>`; return; }

    const progress = state.allDone
      ? `${state.totalCount}/${state.totalCount} Quests Complete — Ready to explore freely`
      : `${state.completedCount}/${state.totalCount} Completed · Auto-checks as you click`;

    const items = this._steps.map((s) => {
      const done = this._completed.has(s.id);
      return `<li class="step${done ? ' is-done' : ''}" data-tour-step="${escapeHtml(s.id)}" data-step-done="${done ? 'true' : 'false'}"><div class="step-top"><span class="badge" aria-hidden="true">${done ? '&#10003;' : s.stepNumber}</span><strong class="step-title">${escapeHtml(s.title)}</strong></div><p class="step-why">${escapeHtml(s.why)}</p><button type="button" class="cta" data-tour-action="${escapeHtml(s.id)}"${done ? ' disabled aria-disabled="true"' : ''}>${escapeHtml(done ? 'Completed' : s.ctaLabel)}</button></li>`;
    }).join('');

    const dismissLabel = state.allDone ? 'Done · Hide' : 'Dismiss';
    const dismissAria = state.allDone ? 'Done, hide guided walkthrough' : 'Dismiss guided walkthrough';
    root.innerHTML = `<style>${GUIDED_TOUR_STYLES}</style><section class="card" aria-label="${escapeHtml(this._eyebrow)}"><div class="head"><div><span class="eyebrow">${escapeHtml(this._eyebrow)}</span><h2 class="heading">${escapeHtml(this._heading)}</h2></div><div class="controls"><span class="progress" aria-live="polite">${escapeHtml(progress)}</span><button type="button" class="dismiss" data-tour-action="dismiss" aria-label="${dismissAria}">${dismissLabel}</button></div></div><ol class="steps">${items}</ol></section>`;

    root.querySelectorAll('button[data-tour-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true') return;
        const action = btn.getAttribute('data-tour-action') || '';
        if (action === 'dismiss') this.dismiss();
        else if (action) { this._onStepAction?.(action); emitComponentEvent(this, 'sbc-tour-step', { stepId: action }); }
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-guided-tour': SbcGuidedTour;
  }
}
