import {
  AUTH_FLOW_FIELD_TYPE,
  AUTH_FLOW_STEP_STATUS,
  type AuthFlowPlugin,
  type AuthFlowStepField,
  type AuthFlowStepSpec,
  type AuthFlowStepStatus,
} from '@openwebclient/data-types/account';
import { escapeHtml, isObjectLike, readElementValue } from '@openwebclient/ui-kit/dom-utils';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy, type AccountLabelKey } from '../accountCopy.ts';
import { ACCOUNT_MENU_ATTR } from '../menu/accountMenuEvents.ts';
import { STEP_FLOW_STYLES } from './stepFlowStyles.ts';

const copy = (key: AccountLabelKey): string => escapeHtml(resolveAccountCopy(key));

/** Minimal structural interface for safely capturing and restoring DOM focus across Shadow DOM boundaries. */
export interface FocusableTarget {
  focus?: () => void; blur?: () => void; isConnected?: boolean;
  tagName?: string; hasAttribute?: (name: string) => boolean; getClientRects?: () => { length: number };
}

const toFocusable = (val: unknown): FocusableTarget | null => (isObjectLike(val) ? val : null);

/** Returns true when `target` is a connected, visible, focusable element (excluding closed `<sbc-account-menu>`). */
export const isVisibleFocusable = (target: FocusableTarget | null): target is FocusableTarget => {
  if (!target || typeof target.focus !== 'function' || target.isConnected === false) return false;
  if (target.tagName?.toUpperCase() === 'SBC-ACCOUNT-MENU' && target.hasAttribute && !target.hasAttribute(ACCOUNT_MENU_ATTR.OPEN)) return false;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' && typeof Element !== 'undefined' && target instanceof Element) {
    const style = window.getComputedStyle(target);
    if (style.display === 'none' || style.visibility === 'hidden' || target.getClientRects().length === 0) return false;
  }
  return true;
};

/** Captures the currently focused visible element outside `host`, skipping hidden menus and `body`. */
export const captureVisibleFocusTarget = (host: unknown): FocusableTarget | null => {
  if (typeof document === 'undefined') return null;
  const active = toFocusable(document.activeElement);
  if (!active || active === host || active === document.body || active === document.documentElement) return null;
  return isVisibleFocusable(active) ? active : null;
};

/** Restores focus to `target` if still connected and visible; otherwise blurs `host` and focuses `document.body`. */
export const restoreFocusSafely = (target: FocusableTarget | null, host: unknown): void => {
  if (isVisibleFocusable(target)) { target.focus?.(); return; }
  if (typeof document === 'undefined') return;
  const active = toFocusable(document.activeElement);
  if (active === host) active?.blur?.();
  toFocusable(document.body)?.focus?.();
};

/** Finds the first step index at or after `startIndex` whose `shouldSkip` predicate returns false. */
export const findNextVisibleStepIndex = (
  plugin: AuthFlowPlugin | null,
  ctx: Record<string, unknown>,
  startIndex: number,
): number => {
  const steps = plugin?.steps ?? [];
  for (let i = startIndex; i < steps.length; i += 1) {
    if (!steps[i]?.shouldSkip?.(ctx)) return i;
  }
  return -1;
};

/** Resolves field definitions for a step against the current flow context. */
export const resolveStepFields = (
  step: AuthFlowStepSpec,
  ctx: Record<string, unknown>,
): ReadonlyArray<AuthFlowStepField> => {
  if (!step.fields) return [];
  return typeof step.fields === 'function' ? step.fields(ctx) : step.fields;
};

/** Reads current form field values from shadow DOM while updating the draft cache. */
export const captureStepDraftValues = (
  root: ShadowRoot,
  fields: ReadonlyArray<AuthFlowStepField>,
  draftValues: Record<string, string>,
): Record<string, string> => {
  const values: Record<string, string> = {};
  for (const field of fields) {
    const el = root.querySelector(`[name="${field.name}"]`);
    const val = el ? readElementValue(el) : (draftValues[field.name] ?? field.value ?? '');
    values[field.name] = val;
    draftValues[field.name] = val;
  }
  return values;
};

/** Renderable state snapshot for `<sbc-step-flow-modal>`. */
export interface StepFlowRenderState {
  readonly step: AuthFlowStepSpec;
  readonly stepPosition: number;
  readonly totalSteps: number;
  readonly fields: ReadonlyArray<AuthFlowStepField>;
  readonly values: Readonly<Record<string, string>>;
  readonly status: AuthFlowStepStatus;
  readonly errorMessage: string;
}

const renderFieldHtml = (field: AuthFlowStepField, currentValue: string): string => {
  const id = `step-field-${escapeHtml(field.name)}`;
  const labelHtml = `<label for="${id}">${escapeHtml(field.label)}</label>`;

  if (field.type === AUTH_FLOW_FIELD_TYPE.READONLY) {
    return `<div class="field">${labelHtml}<div class="readonly-box" id="${id}" data-field-readonly="${escapeHtml(field.name)}">${escapeHtml(currentValue)}</div></div>`;
  }

  if (field.type === AUTH_FLOW_FIELD_TYPE.SELECT) {
    const options = (field.options ?? [])
      .map(
        (opt) =>
          `<option value="${escapeHtml(opt.value)}"${opt.value === currentValue ? ' selected' : ''}>${escapeHtml(opt.label)}</option>`,
      )
      .join('');
    return `<div class="field">${labelHtml}<select id="${id}" name="${escapeHtml(field.name)}">${options}</select></div>`;
  }

  const inputType =
    field.type === AUTH_FLOW_FIELD_TYPE.PASSWORD || field.type === AUTH_FLOW_FIELD_TYPE.URL
      ? field.type
      : AUTH_FLOW_FIELD_TYPE.TEXT;
  const placeholder = field.placeholder ? ` placeholder="${escapeHtml(field.placeholder)}"` : '';
  const required = field.required ? ' required' : '';
  return `<div class="field">${labelHtml}<input id="${id}" name="${escapeHtml(field.name)}" type="${inputType}" value="${escapeHtml(currentValue)}"${placeholder}${required} /></div>`;
};

/** Builds the complete Shadow DOM markup for `<sbc-step-flow-modal>`. */
export const renderStepFlowMarkup = (state: StepFlowRenderState | null): string => {
  if (!state) return `<style>${STEP_FLOW_STYLES}</style>`;

  const busy = state.status === AUTH_FLOW_STEP_STATUS.PENDING;
  const errorHtml =
    state.status === AUTH_FLOW_STEP_STATUS.ERROR && state.errorMessage
      ? `<div class="error-banner" role="alert">${escapeHtml(state.errorMessage)}</div>`
      : '';

  const fieldsHtml = state.fields
    .map((field) => renderFieldHtml(field, state.values[field.name] ?? field.value ?? ''))
    .join('');

  return `<style>${STEP_FLOW_STYLES}</style><div class="backdrop" data-flow-backdrop="true"></div>` +
    `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="step-flow-title">` +
    `<div class="top-bar"><button type="button" class="icon-btn" data-flow-back="true" aria-label="${copy(ACCOUNT_LABEL_KEY.STEP_FLOW_BACK_ARIA)}">&larr;</button>` +
    `<span class="step-pill">${copy(ACCOUNT_LABEL_KEY.STEP_FLOW_STEP_PREFIX)} ${state.stepPosition} ${copy(ACCOUNT_LABEL_KEY.STEP_FLOW_STEP_OF)} ${state.totalSteps}</span>` +
    `<button type="button" class="icon-btn" data-flow-close="true" aria-label="${copy(ACCOUNT_LABEL_KEY.STEP_FLOW_CLOSE_ARIA)}">&times;</button></div>` +
    `<h2 id="step-flow-title">${escapeHtml(state.step.title)}</h2>` +
    `${state.step.subtitle ? `<p class="subtitle">${escapeHtml(state.step.subtitle)}</p>` : ''}${errorHtml}` +
    `<form novalidate>${fieldsHtml}<button type="submit" class="primary-btn"${busy ? ' disabled' : ''}>${busy ? copy(ACCOUNT_LABEL_KEY.STEP_FLOW_WORKING) : escapeHtml(state.step.primaryActionLabel)}</button></form></div>`;
};
