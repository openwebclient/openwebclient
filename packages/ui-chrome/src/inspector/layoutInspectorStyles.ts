import { SBC_Z_INDEX } from '@openwebclient/ui-tokens/constants';
import { getActiveTheme } from '@openwebclient/ui-tokens/theme';
import { escapeHtml, setControlDisabled, setElementHidden, writeElementChecked, writeElementValue } from '@openwebclient/ui-kit/dom-utils';
import type { ResolvedDisplayLayout } from '../layout/types.ts';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-tokens/tokens';
import { DEVTOOLS_LABEL_KEY, resolveDevToolsCopy } from '../devtools/devToolsCopy.ts';
import type { LayoutSweepAuditReport } from './layoutInspectorAudit.ts';
import { LAYOUT_BREAKPOINT_TICKS, LAYOUT_INSPECTOR_PRESETS } from './layoutInspectorPresets.ts';
import { renderThemeInspectorSection, THEME_SECTION_STYLES } from './layoutInspectorThemeSection.ts';

/** Render input snapshot for `<sbc-layout-inspector>`. */
export interface LayoutInspectorRenderState {
  readonly open: boolean;
  readonly layout: ResolvedDisplayLayout;
  readonly activePresetId: string | null;
  readonly boxLeaks: number;
  readonly shareableQuery: string;
  readonly lastAudit: LayoutSweepAuditReport | null;
}

const INSPECTOR_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8M12 18v2M7 9h4M7 13h10"/></svg>';

/** Cinema-grade glassmorphic stylesheet for `<sbc-layout-inspector>`. */
export const LAYOUT_INSPECTOR_STYLES = `:host{display:inline-block;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:${SBC_DESIGN_TOKENS.text}}:host([hide-trigger]) .trigger{display:none}.trigger{display:inline-flex;align-items:center;gap:.45rem;min-height:36px;padding:0 .85rem;border-radius:999px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:var(--sbc-surface-glass,rgba(11,12,16,.86));backdrop-filter:blur(16px);color:${SBC_DESIGN_TOKENS.text};font-size:.78rem;font-weight:700;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.25)}.trigger:hover,.trigger:focus-visible{border-color:${SBC_DESIGN_TOKENS.borderAccent};outline:none}.panel{position:fixed;right:18px;top:70px;z-index:${SBC_Z_INDEX.OVERLAY_PANEL};width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 88px);overflow-y:auto;padding:1rem;border-radius:14px;background:var(--sbc-surface,rgba(11,12,16,.96));border:1px solid var(--sbc-border-strong,rgba(255,255,255,.12));box-shadow:0 24px 64px rgba(0,0,0,.38),var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.08));backdrop-filter:blur(20px);display:grid;gap:.82rem}.head{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding-bottom:.6rem;border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08))}.title{margin:0;font-size:.94rem;font-weight:800;letter-spacing:-.01em}.sub{font-size:.72rem;color:${SBC_DESIGN_TOKENS.textMuted}}.btn{min-height:36px;padding:.35rem .72rem;border-radius:8px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));background:var(--sbc-surface-elevated,rgba(255,255,255,.06));color:${SBC_DESIGN_TOKENS.text};font-size:.76rem;font-weight:700;cursor:pointer;font-family:inherit}.btn:hover,.btn:focus-visible{border-color:${SBC_DESIGN_TOKENS.borderAccent};outline:none}.btn.active{background:${SBC_DESIGN_TOKENS.text};color:${SBC_DESIGN_TOKENS.canvas};border-color:${SBC_DESIGN_TOKENS.text}}.btn.primary{background:${SBC_DESIGN_TOKENS.primary};border-color:transparent;color:${SBC_DESIGN_TOKENS.onPrimary}}.sec{display:grid;gap:.45rem}.sec-head{display:flex;align-items:center;justify-content:space-between;gap:.5rem}.sec-label{font-size:.68rem;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:${SBC_DESIGN_TOKENS.textMuted}}.switch-row{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.55rem .7rem;border-radius:10px;background:var(--sbc-surface-elevated,rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-size:.8rem}.chips{display:flex;flex-wrap:wrap;gap:.38rem}.chip{min-height:36px;padding:.28rem .6rem;border-radius:999px;border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-elevated,rgba(255,255,255,.05));color:${SBC_DESIGN_TOKENS.textSecondary};font-size:.72rem;font-weight:600;cursor:pointer;font-family:inherit}.chip.active{background:${SBC_DESIGN_TOKENS.text};color:${SBC_DESIGN_TOKENS.canvas};border-color:${SBC_DESIGN_TOKENS.text}}.chip:focus-visible{outline:2px solid ${SBC_DESIGN_TOKENS.borderAccent};outline-offset:1px}.chip:disabled,.num:disabled,.btn:disabled,.range:disabled{opacity:.45;cursor:not-allowed}.strict-reason{font-size:.74rem;line-height:1.4;color:${SBC_DESIGN_TOKENS.textSecondary};padding:.44rem .6rem;border-radius:8px;background:var(--sbc-tint-subtle,rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.08))}.strict-reason[hidden]{display:none}.dim-row{display:grid;grid-template-columns:1fr auto 1fr auto;gap:.42rem;align-items:center}.num{min-height:36px;width:100%;padding:.3rem .52rem;border-radius:8px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));background:${SBC_DESIGN_TOKENS.surfaceDeep};color:${SBC_DESIGN_TOKENS.text};font:700 .8rem ui-monospace,monospace;font-variant-numeric:tabular-nums}.range{width:100%;min-height:var(--sbc-hit-target-min,40px);margin:0;cursor:pointer;touch-action:pan-y;accent-color:${SBC_DESIGN_TOKENS.primary}}.ticks{display:flex;justify-content:space-between;font:600 .68rem ui-monospace,monospace;color:${SBC_DESIGN_TOKENS.textMuted};font-variant-numeric:tabular-nums}.readout{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.38rem}.cell{padding:.44rem .52rem;border-radius:8px;background:var(--sbc-surface-elevated,rgba(255,255,255,.04));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-variant-numeric:tabular-nums}.cell b{display:block;font-size:.64rem;text-transform:uppercase;letter-spacing:.06em;color:${SBC_DESIGN_TOKENS.textMuted}}.cell span{font-size:.78rem;font-weight:700}.ok{color:${SBC_DESIGN_TOKENS.success}}.warn{color:${SBC_DESIGN_TOKENS.danger}}.query{font:600 .72rem ui-monospace,monospace;color:${SBC_DESIGN_TOKENS.textSecondary};background:${SBC_DESIGN_TOKENS.surfaceDeep};border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-radius:8px;padding:.4rem .55rem;overflow-x:auto;white-space:nowrap}.foot{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}@media (max-width:480px){.trigger{min-width:36px;padding:0 .55rem;gap:0;justify-content:center}.trigger-label{display:none}.panel{right:12px;top:auto;bottom:calc(74px + env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 140px)}}@media (prefers-reduced-motion:reduce){*{transition:none!important}}@media (forced-colors:active){.panel,.btn,.chip{border:1px solid CanvasText}}`;

/** Renders the complete shadow DOM markup for `<sbc-layout-inspector>`. */
export const renderLayoutInspectorMarkup = (state: LayoutInspectorRenderState): string => {
  const { open, layout, activePresetId, boxLeaks, shareableQuery, lastAudit } = state;
  const trigger = `<button type="button" class="trigger" data-action="toggle" aria-expanded="${open ? 'true' : 'false'}" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_TRIGGER))}" title="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_TRIGGER_TITLE))}">${INSPECTOR_ICON}<span class="trigger-label">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_TRIGGER))}</span></button>`;
  if (!open) return `<style>${LAYOUT_INSPECTOR_STYLES}</style>${trigger}`;

  const locked = layout.strictBinding;
  const lockAttrs = locked ? ' disabled aria-disabled="true"' : '';
  const chips = LAYOUT_INSPECTOR_PRESETS.map(
    (p) => `<button type="button" class="chip${activePresetId === p.id ? ' active' : ''}" data-preset="${escapeHtml(p.id)}" aria-pressed="${activePresetId === p.id ? 'true' : 'false'}"${lockAttrs}>${escapeHtml(p.label)}</button>`,
  ).join('');

  const ticks = LAYOUT_BREAKPOINT_TICKS.map((w) => `<span>${w}</span>`).join('');
  const sweepText = lastAudit
    ? `Sweep ${lastAudit.totalSteps} steps · ${lastAudit.totalLeaks} leaks (${lastAudit.passed ? 'PASS' : 'FAIL'})`
    : resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_SWEEP_HINT);

  return `<style>${LAYOUT_INSPECTOR_STYLES}${THEME_SECTION_STYLES}</style>${trigger}<aside class="panel" role="dialog" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_PANEL_ARIA))}">
    <div class="head"><div><h2 class="title">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_TITLE))}</h2><div class="sub">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_SUBTITLE))}</div></div><button type="button" class="btn" data-action="close">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_CLOSE))}</button></div>
    <div class="sec"><span class="sec-label">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_FLAG_SECTION))}</span><label class="switch-row"><span><strong>${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_STRICT_LABEL))}</strong></span><input type="checkbox" data-control="strict" ${locked ? 'checked' : ''} aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_STRICT_ARIA))}" /></label><div class="strict-reason" data-readout="strict-reason"${locked ? '' : ' hidden'}>${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_STRICT_REASON))}</div></div>
    <div class="sec"><span class="sec-label">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_PRESETS_SECTION))}</span><div class="chips">${chips}</div></div>
    <div class="sec"><div class="sec-head"><span class="sec-label">${resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_DIMS_SECTION)}</span><span class="sub" data-readout="scale">${layout.scale01.toFixed(2)} · ${Math.round(layout.containerWidth)}×${Math.round(layout.containerHeight)}px</span></div>
      <div class="dim-row">
        <input class="num" type="number" min="240" max="3840" data-control="width" value="${Math.round(layout.containerWidth)}" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_WIDTH_ARIA))}"${lockAttrs} />
        <span>×</span>
        <input class="num" type="number" min="240" max="2160" data-control="height" value="${Math.round(layout.containerHeight)}" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_HEIGHT_ARIA))}"${lockAttrs} />
        <button type="button" class="btn" data-action="rotate" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_ROTATE_ARIA))}"${lockAttrs}>${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_ROTATE))}</button>
      </div>
      <input class="range" type="range" min="0" max="1" step="0.01" data-control="scale" value="${layout.scale01.toFixed(2)}" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_SCALE_ARIA))}"${lockAttrs} />
      <div class="ticks">${ticks}</div>
    </div>
    <div class="sec"><span class="sec-label">${resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_AUDIT_SECTION)}</span>
      <div class="readout">
        <div class="cell"><b>mode</b><span data-readout="mode">${escapeHtml(layout.mode)}</span></div>
        <div class="cell"><b>navChrome</b><span data-readout="navChrome">${escapeHtml(layout.navChrome)}</span></div>
        <div class="cell"><b>gridColumns</b><span data-readout="gridColumns">${layout.gridColumns}</span></div>
        <div class="cell"><b>heroDensity</b><span data-readout="heroDensity">${escapeHtml(layout.heroDensity)}</span></div>
        <div class="cell"><b>strictBinding</b><span data-readout="strictBinding">${String(layout.strictBinding)}</span></div>
        <div class="cell"><b>${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_BOX_LEAKS))}</b><span data-readout="boxLeaks" class="${boxLeaks === 0 ? 'ok' : 'warn'}">${boxLeaks}</span></div>
      </div>
      <div class="foot">
        <span class="sub" data-readout="sweep">${escapeHtml(sweepText)}</span>
        <button type="button" class="btn primary" data-action="sweep">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_SWEEP_BTN))}</button>
      </div>
      <div class="query" data-readout="query">URL: ${escapeHtml(shareableQuery || resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.INSPECTOR_CLEAN_URL))}</div>
    </div>
    ${renderThemeInspectorSection(getActiveTheme().id)}
  </aside>`;
};

/** Patches `<sbc-layout-inspector>` live readouts in-place so slider dragging never destroys Shadow DOM nodes. */
export const patchLayoutInspectorReadouts = (
  root: ShadowRoot | null,
  state: LayoutInspectorRenderState,
  skipScaleValue = false,
): boolean => {
  if (!root || !state.open) return false;
  const modeEl = root.querySelector('[data-readout="mode"]');
  if (!modeEl) return false;

  const { layout, activePresetId, boxLeaks, shareableQuery } = state;
  const activeEl: Element | null = root.activeElement;
  const readouts: ReadonlyArray<readonly [string, string]> = [
    ['navChrome', layout.navChrome], ['gridColumns', String(layout.gridColumns)], ['heroDensity', layout.heroDensity],
    ['strictBinding', String(layout.strictBinding)], ['query', `URL: ${shareableQuery || '(auto — clean URL)'}`],
    ['scale', `${layout.scale01.toFixed(2)} · ${Math.round(layout.containerWidth)}×${Math.round(layout.containerHeight)}px`],
  ];

  modeEl.textContent = layout.mode;
  for (const [key, txt] of readouts) { const el = root.querySelector(`[data-readout="${key}"]`); if (el) el.textContent = txt; }

  const leaksEl = root.querySelector('[data-readout="boxLeaks"]');
  if (leaksEl) { leaksEl.textContent = String(boxLeaks); leaksEl.classList?.toggle('ok', boxLeaks === 0); leaksEl.classList?.toggle('warn', boxLeaks > 0); }

  const locked = layout.strictBinding;
  setElementHidden(root.querySelector('[data-readout="strict-reason"]'), !locked);

  const strictEl = root.querySelector('input[data-control="strict"]');
  if (strictEl) writeElementChecked(strictEl, locked);

  const wEl = root.querySelector('input[data-control="width"]');
  if (wEl && activeEl !== wEl) writeElementValue(wEl, String(Math.round(layout.containerWidth)));
  setControlDisabled(wEl, locked);

  const hEl = root.querySelector('input[data-control="height"]');
  if (hEl && activeEl !== hEl) writeElementValue(hEl, String(Math.round(layout.containerHeight)));
  setControlDisabled(hEl, locked);

  setControlDisabled(root.querySelector('button[data-action="rotate"]'), locked);

  const sEl = root.querySelector('input[data-control="scale"]');
  if (sEl && !skipScaleValue && activeEl !== sEl) writeElementValue(sEl, layout.scale01.toFixed(2));
  setControlDisabled(sEl, locked);

  root.querySelectorAll('button[data-preset]').forEach((btn) => {
    const isActive = btn.getAttribute('data-preset') === activePresetId;
    btn.classList?.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    setControlDisabled(btn, locked);
  });
  return true;
};
