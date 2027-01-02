import { SBC_BREAKPOINTS } from '@openwebclient/ui-tokens/constants';
import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { CHROME_LABEL_KEY, resolveChromeCopy } from './chromeCopy.ts';
import { GUIDED_TOUR_DOM_ATTR } from './guidedTourEnums.ts';
import type { GuidedTourStep } from './types.ts';

export const GUIDED_TOUR_STYLES = `:host{display:block;position:relative;width:100%;max-width:100%;box-sizing:border-box;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}:host([hidden]){display:none!important}.card{box-sizing:border-box;min-width:0;max-width:100%;padding:.75rem 1.1rem;border-radius:var(--sbc-radius-lg,14px);background:var(--sbc-surface-glass,rgba(16,19,27,.86));backdrop-filter:blur(14px);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));box-shadow:var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.07)),0 18px 44px rgba(0,0,0,.48);display:grid;gap:.6rem;transition:opacity 150ms ease,border-color 150ms ease}.head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.55rem}.eyebrow{font-size:.68rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4)}.heading{margin:.1rem 0 0;font-size:1rem;font-weight:800;letter-spacing:-.02em;color:var(--sbc-text,#f5f7fa)}.controls{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem}.progress{font-size:.74rem;font-weight:700;color:var(--sbc-success,#16a34a);padding:.22rem .6rem;border-radius:999px;background:rgba(22,163,74,.12);border:1px solid rgba(22,163,74,.32);font-variant-numeric:tabular-nums}.dismiss,.cta{min-height:32px;padding:.26rem .72rem;border-radius:8px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:var(--sbc-surface-elevated,rgba(255,255,255,.06));color:var(--sbc-text,#f5f7fa);font:700 .76rem inherit;cursor:pointer;transition:border-color 150ms ease,background-color 150ms ease,color 150ms ease,box-shadow 150ms ease}.dismiss{border-radius:999px;flex-shrink:0;white-space:nowrap}.dismiss:hover,.dismiss:focus-visible,.cta:hover,.cta:focus-visible{border-color:var(--sbc-border-accent,#fff);background:var(--sbc-surface-hover,rgba(255,255,255,.14));box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-accent,#fff));outline:none}.steps{list-style:none;margin:0;padding:0;min-width:0;max-width:100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.6rem}.step{display:flex;flex-direction:column;gap:.32rem;padding:.6rem .78rem;border-radius:11px;background:var(--sbc-surface-elevated,rgba(255,255,255,.03));border:1px solid var(--sbc-border,rgba(255,255,255,.08));transition:background-color 150ms ease,border-color 150ms ease}.step.is-done{background:rgba(22,163,74,.08);border-color:rgba(22,163,74,.38)}.step-top{display:flex;align-items:flex-start;gap:.5rem}.badge{flex:none;width:20px;height:20px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:800;background:var(--sbc-tint-hover,rgba(255,255,255,.12));color:var(--sbc-text,#f5f7fa);transition:background-color 150ms ease,color 150ms ease}.step.is-done .badge{background:var(--sbc-success,#16a34a);color:var(--sbc-on-primary,#fff)}.step-title{font-size:.84rem;line-height:1.3;color:var(--sbc-text,#f5f7fa)}.step-why{margin:0;font-size:.75rem;line-height:1.38;color:var(--sbc-text-secondary,#cbd2dc);flex:1}.cta{align-self:flex-start}.cta:disabled{cursor:default}.step.is-done .cta{background:rgba(22,163,74,.14);border-color:rgba(22,163,74,.42);color:var(--sbc-success,#16a34a)}@media (prefers-reduced-motion:reduce){.card,.dismiss,.cta,.step,.badge{transition:none}}@media (max-width:${SBC_BREAKPOINTS.COMPACT}px){.card{padding:.65rem .85rem;gap:.45rem}.heading{font-size:.92rem}.progress{font-size:.7rem;padding:.18rem .5rem}.steps{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(220px,84%);overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin;padding-bottom:.15rem}.step{scroll-snap-align:start;min-width:0;padding:.52rem .68rem;gap:.26rem}.step-why{font-size:.72rem;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}@media (forced-colors:active){.card,.step,.cta,.dismiss{border:1px solid CanvasText}}`;

/** State payload passed to `<sbc-guided-tour>` Shadow DOM skeleton and patch helpers. */
export interface GuidedTourDomState {
  readonly steps: ReadonlyArray<GuidedTourStep>;
  readonly completed: ReadonlySet<string>;
  readonly eyebrow: string;
  readonly heading: string;
  readonly progress: string;
  readonly dismissLabel: string;
  readonly dismissAria: string;
}

/** Builds the initial Shadow DOM skeleton markup for `<sbc-guided-tour>`. */
export const buildGuidedTourHtml = (state: GuidedTourDomState): string => {
  const { steps, completed, eyebrow, heading, progress, dismissLabel, dismissAria } = state;
  const items = steps.map((s) => {
    const done = completed.has(s.id);
    const id = escapeHtml(s.id);
    return `<li class="step${done ? ' is-done' : ''}" data-tour-step="${id}" ${GUIDED_TOUR_DOM_ATTR.DATA_STEP_DONE}="${done ? 'true' : 'false'}"><div class="step-top"><span class="badge" data-step-badge="${id}" aria-hidden="true">${done ? '\u2713' : s.stepNumber}</span><strong class="step-title" data-step-title="${id}">${escapeHtml(s.title)}</strong></div><p class="step-why" data-step-why="${id}">${escapeHtml(s.why)}</p><button type="button" class="cta" data-tour-action="${id}"${done ? ` ${GUIDED_TOUR_DOM_ATTR.DISABLED} ${GUIDED_TOUR_DOM_ATTR.ARIA_DISABLED}="true"` : ''}>${escapeHtml(done ? resolveChromeCopy(CHROME_LABEL_KEY.TOUR_STEP_COMPLETED) : s.ctaLabel)}</button></li>`;
  }).join('');

  return `<style>${GUIDED_TOUR_STYLES}</style><section class="card" aria-label="${escapeHtml(eyebrow)}"><div class="head"><div><span class="eyebrow">${escapeHtml(eyebrow)}</span><h2 class="heading">${escapeHtml(heading)}</h2></div><div class="controls"><span class="progress" aria-live="polite">${escapeHtml(progress)}</span><button type="button" class="dismiss" data-tour-action="dismiss" aria-label="${dismissAria}">${dismissLabel}</button></div></div><ol class="steps">${items}</ol></section>`;
};

const patchStepDom = (root: ShadowRoot, step: GuidedTourStep, done: boolean): void => {
  const stepEl = root.querySelector(`li[data-tour-step="${step.id}"]`);
  if (stepEl) {
    stepEl.classList.toggle('is-done', done);
    stepEl.setAttribute(GUIDED_TOUR_DOM_ATTR.DATA_STEP_DONE, done ? 'true' : 'false');
  }

  const badgeEl = root.querySelector(`[data-step-badge="${step.id}"]`);
  const badgeText = done ? '\u2713' : String(step.stepNumber);
  if (badgeEl && badgeEl.textContent !== badgeText) badgeEl.textContent = badgeText;

  const titleEl = root.querySelector(`[data-step-title="${step.id}"]`);
  if (titleEl && titleEl.textContent !== step.title) titleEl.textContent = step.title;

  const whyEl = root.querySelector(`[data-step-why="${step.id}"]`);
  if (whyEl && whyEl.textContent !== step.why) whyEl.textContent = step.why;

  const btn = root.querySelector(`button[data-tour-action="${step.id}"]`);
  if (!btn) return;

  const label = done ? resolveChromeCopy(CHROME_LABEL_KEY.TOUR_STEP_COMPLETED) : step.ctaLabel;
  if (btn.textContent !== label) btn.textContent = label;

  if (done) {
    btn.setAttribute(GUIDED_TOUR_DOM_ATTR.DISABLED, '');
    btn.setAttribute(GUIDED_TOUR_DOM_ATTR.ARIA_DISABLED, 'true');
    if ('disabled' in btn && typeof btn.disabled === 'boolean') btn.disabled = true;
  } else {
    btn.removeAttribute(GUIDED_TOUR_DOM_ATTR.DISABLED);
    btn.removeAttribute(GUIDED_TOUR_DOM_ATTR.ARIA_DISABLED);
    if ('disabled' in btn && typeof btn.disabled === 'boolean') btn.disabled = false;
  }
};

/** Patches `<sbc-guided-tour>` Shadow DOM nodes in-place without wiping `shadowRoot.innerHTML`. */
export const patchGuidedTourDom = (root: ShadowRoot, state: GuidedTourDomState): void => {
  const { steps, completed, eyebrow, heading, progress, dismissLabel, dismissAria } = state;

  const card = root.querySelector('section.card');
  if (card && card.getAttribute('aria-label') !== eyebrow) card.setAttribute('aria-label', eyebrow);

  const eyebrowEl = root.querySelector('.eyebrow');
  if (eyebrowEl && eyebrowEl.textContent !== eyebrow) eyebrowEl.textContent = eyebrow;

  const headingEl = root.querySelector('.heading');
  if (headingEl && headingEl.textContent !== heading) headingEl.textContent = heading;

  const progressEl = root.querySelector('.progress');
  if (progressEl && progressEl.textContent !== progress) progressEl.textContent = progress;

  const dismissBtn = root.querySelector('button[data-tour-action="dismiss"]');
  if (dismissBtn) {
    if (dismissBtn.textContent !== dismissLabel) dismissBtn.textContent = dismissLabel;
    if (dismissBtn.getAttribute('aria-label') !== dismissAria) dismissBtn.setAttribute('aria-label', dismissAria);
  }

  for (const step of steps) patchStepDom(root, step, completed.has(step.id));
};
