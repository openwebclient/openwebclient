import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { CHROME_LABEL_KEY, resolveChromeCopy } from './chromeCopy.ts';
import type { PersonaLensEntry } from './types.ts';

export const PERSONA_LENS_STYLES = ':host{display:block;width:100%;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}.card{border-radius:var(--sbc-radius-lg,14px);background:var(--sbc-surface,rgba(20,22,29,.88));border:1px solid var(--sbc-border,rgba(255,255,255,.08));box-shadow:var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.06));transition:border-color 150ms ease,background-color 150ms ease}.lens-summary{list-style:none;min-height:44px;padding:.72rem 1.15rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6rem;cursor:pointer;user-select:none}.lens-summary::-webkit-details-marker{display:none}.lens-summary:focus-visible{outline:2px solid var(--sbc-border-accent,#fff);outline-offset:-2px;border-radius:var(--sbc-radius-lg,14px)}.sum-lead{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem .65rem;min-width:0;flex:1}.eyebrow{font-size:.68rem;font-weight:800;letter-spacing:.11em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4);white-space:nowrap}.role-pill,.pill.active{background:var(--sbc-text,#fff);color:var(--sbc-canvas,#0b0c10)}.role-pill{font-size:.72rem;font-weight:800;padding:.2rem .6rem;border-radius:999px;white-space:nowrap;transition:background-color 150ms ease,color 150ms ease}.preview{font-size:.82rem;font-weight:600;color:var(--sbc-text-secondary,#cbd2dc);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 220px;transition:color 150ms ease}.chip,.pill{border-radius:var(--sbc-radius-pill,999px);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));background:var(--sbc-surface-elevated,rgba(255,255,255,.05));color:var(--sbc-text,#f5f7fa);font-weight:700;transition:border-color 150ms ease,background-color 150ms ease,color 150ms ease,box-shadow 150ms ease}.chip{flex:none;font-size:.72rem;padding:.24rem .68rem}.panel-inner{padding:.2rem 1.15rem 1.2rem;display:grid;gap:.9rem;border-top:1px solid var(--sbc-border,rgba(255,255,255,.08))}.head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;padding-top:.75rem}.heading{margin:0;font-size:1.05rem;font-weight:800;letter-spacing:-.02em}.tabs{display:flex;flex-wrap:wrap;gap:.45rem}.pill{min-height:40px;padding:.42rem .88rem;font:.82rem inherit;font-weight:700;cursor:pointer;touch-action:manipulation}.pill.active{border-color:var(--sbc-text,#fff)}.pill:hover,.pill:focus-visible{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px #fff);outline:none}.body{display:grid;gap:.8rem}.title{margin:0;font-size:.98rem;font-weight:700}.summary{margin:0;font-size:.86rem;color:var(--sbc-text-secondary,#cbd2dc);max-width:72ch;line-height:1.55}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:.6rem}.metric{padding:.6rem .78rem;border-radius:10px;background:var(--sbc-surface-elevated,rgba(255,255,255,.03));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-variant-numeric:tabular-nums}.metric b{display:block;font-size:.66rem;text-transform:uppercase;letter-spacing:.07em;color:var(--sbc-text-muted,#8b93a4);margin-bottom:.18rem}.metric span{font-size:.84rem;font-weight:700}.list{margin:0;padding-inline-start:1.15rem;display:grid;gap:.32rem;font-size:.82rem;color:var(--sbc-text-secondary,#cbd2dc)}@media (prefers-reduced-motion:reduce){.card,.pill,.chip,.role-pill,.preview{transition:none}}@media (forced-colors:active){.card,.pill,.metric,.chip{border:1px solid CanvasText}}';

/** State payload passed to `<sbc-persona-lens>` Shadow DOM skeleton and patch helpers. */
export interface PersonaLensPatchState {
  readonly entries: ReadonlyArray<PersonaLensEntry>;
  readonly active: PersonaLensEntry;
  readonly eyebrow: string;
  readonly heading: string;
  readonly isOpen: boolean;
}

const renderMetricsHtml = (active: PersonaLensEntry): string =>
  active.metrics.map((m) => `<div class="metric"><b>${escapeHtml(m.label)}</b><span>${escapeHtml(m.value)}</span></div>`).join('');

const renderHighlightsHtml = (active: PersonaLensEntry): string =>
  active.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('');

/** Builds the initial Shadow DOM skeleton markup for `<sbc-persona-lens>`. */
export const buildPersonaLensHtml = (state: PersonaLensPatchState): string => {
  const { entries, active, eyebrow, heading, isOpen } = state;
  const tabs = entries.map((role) => {
    const isSelected = role.id === active.id;
    return `<button type="button" role="tab" class="pill${isSelected ? ' active' : ''}" aria-selected="${isSelected ? 'true' : 'false'}" aria-pressed="${isSelected ? 'true' : 'false'}" data-role-tab="${escapeHtml(role.id)}">${escapeHtml(role.label)}</button>`;
  }).join('');

  return `<style>${PERSONA_LENS_STYLES}</style><details class="card" data-glossary-skip="true"${isOpen ? ' open' : ''}><summary class="lens-summary"><span class="sum-lead"><span class="eyebrow">${escapeHtml(eyebrow)}</span><span class="role-pill">${escapeHtml(active.label)}</span><span class="preview">${escapeHtml(active.headline)}</span></span><span class="chip" data-lens-chip>${escapeHtml(resolveChromeCopy(isOpen ? CHROME_LABEL_KEY.PERSONA_COLLAPSE : CHROME_LABEL_KEY.PERSONA_EXPAND))}</span></summary><div class="panel-inner"><div class="head"><h2 class="heading">${escapeHtml(heading)}</h2><div class="tabs" role="tablist" aria-label="${escapeHtml(resolveChromeCopy(CHROME_LABEL_KEY.PERSONA_SWITCHER_ARIA))}">${tabs}</div></div><div class="body" role="tabpanel"><h3 class="title">${escapeHtml(active.headline)}</h3><p class="summary">${escapeHtml(active.summary)}</p><div class="metrics">${renderMetricsHtml(active)}</div><ul class="list">${renderHighlightsHtml(active)}</ul></div></div></details>`;
};

/** Patches `<sbc-persona-lens>` Shadow DOM nodes in-place without wiping `shadowRoot.innerHTML`. */
export const patchPersonaLensDom = (root: ShadowRoot, state: PersonaLensPatchState): void => {
  const { entries, active, eyebrow, heading, isOpen } = state;
  const details = root.querySelector('details');

  if (details) {
    if (isOpen) details.setAttribute('open', '');
    else details.removeAttribute('open');
    if ('open' in details && typeof details.open === 'boolean') details.open = isOpen;
  }

  const patchText = (selector: string, value: string): void => {
    const node = root.querySelector(selector);
    if (node && node.textContent !== value) node.textContent = value;
  };

  patchText('.eyebrow', eyebrow);
  patchText('.role-pill', active.label);
  patchText('.preview', active.headline);
  patchText('[data-lens-chip]', resolveChromeCopy(isOpen ? CHROME_LABEL_KEY.PERSONA_COLLAPSE : CHROME_LABEL_KEY.PERSONA_EXPAND));
  patchText('.heading', heading);

  patchText('.title', active.headline);
  patchText('.summary', active.summary);

  root.querySelectorAll('button[data-role-tab]').forEach((btn) => {
    const roleId = btn.getAttribute('data-role-tab');
    const role = entries.find((e) => e.id === roleId);
    const isSelected = roleId === active.id;

    btn.classList.toggle('active', isSelected);
    btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    if (role && btn.textContent !== role.label) btn.textContent = role.label;
  });

  const metricsEl = root.querySelector('.metrics');
  if (metricsEl && typeof document !== 'undefined') metricsEl.innerHTML = renderMetricsHtml(active);

  const listEl = root.querySelector('.list');
  if (listEl && typeof document !== 'undefined') listEl.innerHTML = renderHighlightsHtml(active);
};
