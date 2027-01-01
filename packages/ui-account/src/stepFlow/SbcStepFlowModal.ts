import {
  AUTH_FLOW_STEP_STATUS,
  type AuthFlowPlugin,
  type AuthFlowStepSpec,
  type AuthFlowStepStatus,
} from '@openwebclient/data-types/account';
import { BaseElement, emitComponentEvent, ensureShadowRoot, isKeyboardEventLike } from '@openwebclient/ui-kit/dom-utils';
import {
  captureStepDraftValues,
  captureVisibleFocusTarget,
  findNextVisibleStepIndex,
  renderStepFlowMarkup,
  resolveStepFields,
  restoreFocusSafely,
  type FocusableTarget,
} from './stepFlowDom.ts';
import { STEP_FLOW_CLOSE_REASON, STEP_FLOW_EVENT, STEP_FLOW_MODAL_ATTR, type StepFlowCloseReason } from './stepFlowEvents.ts';
import { createBrowserHistoryPort, StepFlowHistoryController, type StepFlowHistoryPort } from './stepFlowHistory.ts';

/** Centered dismissible stepped modal (`<sbc-step-flow-modal>`) executing any `AuthFlowPlugin`. */
export class SbcStepFlowModal extends BaseElement {
  private _plugin: AuthFlowPlugin | null = null;
  private _open = false;
  private _context: Record<string, unknown> = {};
  private _historyStack: number[] = [0];
  private _status: AuthFlowStepStatus = AUTH_FLOW_STEP_STATUS.IDLE;
  private _errorMessage = '';
  private _draftValues: Record<string, string> = {};
  private _historyPort: StepFlowHistoryPort | null = createBrowserHistoryPort();
  private _historyCtrl = new StepFlowHistoryController(this._historyPort);
  private _previousFocus: FocusableTarget | null = null;

  static get observedAttributes(): string[] { return [STEP_FLOW_MODAL_ATTR.OPEN]; }

  get plugin(): AuthFlowPlugin | null { return this._plugin; }
  set plugin(value: AuthFlowPlugin | null | undefined) { this._plugin = value ?? null; this.resetFlowState(); this.render(); }

  get open(): boolean { return this._open; }
  set open(value: boolean) {
    const next = Boolean(value);
    if (this._open === next) return;
    if (next) this.openFlow();
    else this.close(STEP_FLOW_CLOSE_REASON.PROGRAMMATIC);
  }

  set historyPort(port: StepFlowHistoryPort | null | undefined) {
    this._historyPort = port ?? null;
    this._historyCtrl.detach();
    this._historyCtrl = new StepFlowHistoryController(this._historyPort);
  }

  openFlow(plugin?: AuthFlowPlugin): void {
    if (plugin) this._plugin = plugin;
    this.resetFlowState();
    this._previousFocus = captureVisibleFocusTarget(this);
    this._open = true;
    this.toggleAttribute?.(STEP_FLOW_MODAL_ATTR.OPEN, true);

    this._historyCtrl.attach(() => this.handlePopBack());
    this.render();
    emitComponentEvent(this, STEP_FLOW_EVENT.OPEN, { pluginId: this._plugin?.id ?? null });
  }

  close(reason: StepFlowCloseReason = STEP_FLOW_CLOSE_REASON.CLOSE_BUTTON): void {
    if (!this._open) return;
    this._open = false;
    this.toggleAttribute?.(STEP_FLOW_MODAL_ATTR.OPEN, false);
    this._historyCtrl.detach();
    this.render();

    restoreFocusSafely(this._previousFocus, this);
    this._previousFocus = null;
    emitComponentEvent(this, STEP_FLOW_EVENT.CLOSE, { reason });
  }

  back(): void { this._historyCtrl.triggerBack(() => this.handlePopBack()); }

  connectedCallback(): void {
    this._open = this.hasAttribute?.(STEP_FLOW_MODAL_ATTR.OPEN) ?? false;
    if (typeof document !== 'undefined') {
      const onKeyDown = (ev: Event): void => { if (this._open && isKeyboardEventLike(ev) && ev.key === 'Escape') { ev.preventDefault?.(); this.close(STEP_FLOW_CLOSE_REASON.ESCAPE); } };
      document.addEventListener('keydown', onKeyDown);
      this.registerCleanup(() => { document.removeEventListener('keydown', onKeyDown); this._historyCtrl.detach(); });
    }
    this.render();
  }

  attributeChangedCallback(name: string): void { if (name === STEP_FLOW_MODAL_ATTR.OPEN) { this._open = this.hasAttribute?.(STEP_FLOW_MODAL_ATTR.OPEN) ?? false; this.render(); } }

  private resetFlowState(): void {
    this._context = this._plugin?.initialContext ? { ...this._plugin.initialContext() } : {};
    const first = findNextVisibleStepIndex(this._plugin, this._context, 0);
    this._historyStack = [first >= 0 ? first : 0];
    this._status = AUTH_FLOW_STEP_STATUS.IDLE;
    this._errorMessage = '';
    this._draftValues = {};
  }

  private handlePopBack(): void {
    if (!this._open) return;
    if (this._historyStack.length > 1) { this._historyStack.pop(); this._status = AUTH_FLOW_STEP_STATUS.IDLE; this._errorMessage = ''; this.render(); return; }
    this.close(STEP_FLOW_CLOSE_REASON.BACK_ROOT);
  }

  private async submitCurrentStep(root: ShadowRoot, step: AuthFlowStepSpec): Promise<void> {
    if (this._status === AUTH_FLOW_STEP_STATUS.PENDING) return;
    const values = captureStepDraftValues(root, resolveStepFields(step, this._context), this._draftValues);
    this._status = AUTH_FLOW_STEP_STATUS.PENDING; this._errorMessage = ''; this.render();

    const gate = await step.validateAndAdvance(values, this._context);
    if (!gate.ok) { this._status = AUTH_FLOW_STEP_STATUS.ERROR; this._errorMessage = gate.error; this.render(); return; }

    const currentIdx = this._historyStack[this._historyStack.length - 1] ?? 0;
    const nextIdx = findNextVisibleStepIndex(this._plugin, this._context, currentIdx + 1);
    if (nextIdx >= 0) {
      this._historyStack.push(nextIdx); this._historyCtrl.pushStep(nextIdx);
      this._status = AUTH_FLOW_STEP_STATUS.IDLE; this._errorMessage = ''; this.render(); return;
    }

    this._status = AUTH_FLOW_STEP_STATUS.COMPLETE;
    await this._plugin?.onComplete?.(this._context);
    emitComponentEvent(this, STEP_FLOW_EVENT.COMPLETE, { pluginId: this._plugin?.id ?? null });
    this.close(STEP_FLOW_CLOSE_REASON.COMPLETE);
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const currentIdx = this._historyStack[this._historyStack.length - 1] ?? 0;
    const step = this._plugin?.steps[currentIdx] ?? null;
    if (!this._open || !step || !this._plugin) { root.innerHTML = renderStepFlowMarkup(null); return; }

    root.innerHTML = renderStepFlowMarkup({
      step, stepPosition: currentIdx + 1, totalSteps: this._plugin.steps.length,
      fields: resolveStepFields(step, this._context), values: this._draftValues,
      status: this._status, errorMessage: this._errorMessage,
    });
    root.querySelector('[data-flow-close]')?.addEventListener('click', () => this.close(STEP_FLOW_CLOSE_REASON.CLOSE_BUTTON));
    root.querySelector('[data-flow-backdrop]')?.addEventListener('click', () => this.close(STEP_FLOW_CLOSE_REASON.BACKDROP));
    root.querySelector('[data-flow-back]')?.addEventListener('click', () => this.back());
    root.querySelector('form')?.addEventListener('submit', (ev: Event) => { ev.preventDefault(); void this.submitCurrentStep(root, step); });
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-step-flow-modal': SbcStepFlowModal; } }
