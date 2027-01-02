import { SBC_EVENTS } from '@openwebclient/ui-tokens';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, keepShadowFocus, readElementChecked, readElementValue } from '@openwebclient/ui-kit/dom-utils';
import {
  DEVTOOLS_OVERLAY_STYLES, DEVTOOLS_SLIDERS_SVG, renderDevToolsLayoutSection, renderDevToolsPillGroup,
  syncDevToolsLayoutReadout, type DevToolsLayoutControl, type DevToolsOptionItem,
} from './devToolsStyles.ts';
import { DEVTOOLS_OVERLAY_ATTR } from './devToolsEnums.ts';
import { DEVTOOLS_LABEL_KEY, resolveDevToolsCopy } from './devToolsCopy.ts';

export type { DevToolsLayoutControl, DevToolsOptionItem } from './devToolsStyles.ts';

/** Diagnostic snapshot of theme, target, backend source, feature flags, QoS metrics, and recent events. */
export interface DevToolsSnapshot {
  targetId?: string;
  targetOptions?: ReadonlyArray<DevToolsOptionItem>;
  themeId?: string;
  themeOptions?: ReadonlyArray<DevToolsOptionItem>;
  backendId?: string;
  backendFlavor?: string;
  backendOptions?: ReadonlyArray<DevToolsOptionItem>;
  sourceBusyFlavor?: string | null;
  capabilitySummary?: string;
  route?: string;
  basePath?: string;
  flags?: Record<string, unknown>;
  layoutControl?: DevToolsLayoutControl;
  qos?: Record<string, unknown>;
  recentEvents?: ReadonlyArray<{ eventName: string; timestamp?: number }>;
}

export class SbcDevToolsOverlay extends BaseElement {
  private _snapshot: DevToolsSnapshot = {};
  private _open = false;
  private _compact = false;
  private _scrubbingScale = false;

  set snapshot(val: DevToolsSnapshot | null | undefined) {
    this._snapshot = val ?? {};
    if (this._scrubbingScale && syncDevToolsLayoutReadout(this.shadowRoot, this._snapshot.layoutControl)) return;
    this.render();
  }

  set open(val: boolean) {
    this._open = Boolean(val);
    if (this._open) this.setAttribute?.(DEVTOOLS_OVERLAY_ATTR.OPEN, '');
    else this.removeAttribute?.(DEVTOOLS_OVERLAY_ATTR.OPEN);
    this.render();
  }

  get open(): boolean {
    return this._open;
  }

  set compact(val: boolean) {
    const next = Boolean(val);
    if (this._compact === next) return;
    this._compact = next;
    this.toggleAttribute?.(DEVTOOLS_OVERLAY_ATTR.COMPACT, next);
    this.render();
  }

  get compact(): boolean {
    return this._compact;
  }

  connectedCallback(): void {
    if (this.hasAttribute?.(DEVTOOLS_OVERLAY_ATTR.COMPACT)) this._compact = true;
    this.render();
  }

  private setOpenState(next: boolean): void {
    this._open = next;
    if (this._open) this.setAttribute?.(DEVTOOLS_OVERLAY_ATTR.OPEN, '');
    else this.removeAttribute?.(DEVTOOLS_OVERLAY_ATTR.OPEN);
    this.render();
    emitComponentEvent(this, SBC_EVENTS.DEVTOOLS_TOGGLE, { open: this._open });
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const s = this._snapshot;
    const flags = Object.entries(s.flags || {});
    const events = (s.recentEvents || []).slice(-10);
    const restoreFocus = keepShadowFocus(root, ['data-source', 'data-target', 'data-theme', 'data-layout', 'data-flag', 'data-action']);

    const themeGroup = renderDevToolsPillGroup('theme', resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_THEME_PRESET), s.themeId, s.themeOptions);
    const targetGroup = renderDevToolsPillGroup('target', resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_DEVICE_TARGET), s.targetId, s.targetOptions);
    const sourceGroup = renderDevToolsPillGroup('source', resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_BACKEND_SOURCE), s.backendFlavor, s.backendOptions, false, s.sourceBusyFlavor, resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_SWITCHING));
    const layoutSection = renderDevToolsLayoutSection(s.layoutControl);

    const triggerInner = this._compact
      ? DEVTOOLS_SLIDERS_SVG
      : `<span class="trigger-dot" aria-hidden="true"></span><span>${escapeHtml(resolveDevToolsCopy(this._open ? DEVTOOLS_LABEL_KEY.OVERLAY_CLOSE_LAB : DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER))}</span><span class="kbd">Shift+D</span>`;

    root.innerHTML = `<style>${DEVTOOLS_OVERLAY_STYLES}</style><button type="button" class="trigger ${this._compact ? 'compact' : ''}" data-action="toggle" data-focusable="true" aria-expanded="${this._open ? 'true' : 'false'}" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER_ARIA))}" title="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER_TITLE))}">${triggerInner}</button>${this._open ? `<div class="backdrop" data-action="close"></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_DRAWER_ARIA))}"><div class="drawer-head"><div><h2 class="drawer-title">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_DRAWER_TITLE))}</h2><div class="drawer-sub">${escapeHtml(s.capabilitySummary || `${s.targetId || 'desktop-web'} · ${s.backendId || 'local'}`)}</div></div><button type="button" class="close-btn" data-action="close" data-focusable="true">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_CLOSE))}</button></div>${layoutSection}${themeGroup}${targetGroup}${sourceGroup}<div class="sec"><span class="sec-label">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_FEATURE_FLAGS))}</span>${flags.map(([k, v]) => `<div class="row"><span>${escapeHtml(k)}: <strong>${escapeHtml(String(v))}</strong></span><button type="button" class="flag-btn" data-focusable="true" data-flag="${escapeHtml(k)}">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_TOGGLE))}</button></div>`).join('') || `<div class="meta-box">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_NO_FLAGS))}</div>`}</div><div class="sec"><span class="sec-label">${escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_TELEMETRY))}</span><div class="meta-box"><div><strong>Target:</strong> ${escapeHtml(s.targetId || 'unknown')} · <strong>Backend:</strong> ${escapeHtml(s.backendId || 'unknown')}</div><div><strong>Route:</strong> ${escapeHtml(s.route || '/')} · <strong>Base:</strong> ${escapeHtml(s.basePath || '/')}</div><pre>${escapeHtml(JSON.stringify(s.qos || {}, null, 2))}</pre></div></div><div class="sec"><span class="sec-label">Recent Events (${events.length})</span><div class="meta-box">${events.map((e) => `<div>• ${escapeHtml(e.eventName)}</div>`).join('') || escapeHtml(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_NO_EVENTS))}</div></div></aside>` : ''}`;

    root.querySelector('button[data-action="toggle"]')?.addEventListener('click', () => this.setOpenState(!this._open));
    root.querySelectorAll('[data-action="close"]').forEach((el) => el.addEventListener('click', () => this.setOpenState(false)));

    const selectors: ReadonlyArray<readonly [string, string, string]> = [
      ['theme', SBC_EVENTS.DEVTOOLS_THEME_CHANGE, 'themeId'], ['target', SBC_EVENTS.DEVTOOLS_TARGET_CHANGE, 'targetId'],
      ['source', SBC_EVENTS.DEVTOOLS_SOURCE_CHANGE, 'flavor'], ['layout', SBC_EVENTS.DEVTOOLS_LAYOUT_MODE_CHANGE, 'mode'],
    ];

    for (const [attr, eventName, field] of selectors) {
      root.querySelectorAll(`button[data-${attr}]`).forEach((btn) => btn.addEventListener('click', () => {
        if (btn.getAttribute('aria-disabled') === 'true') return;
        const val = btn.getAttribute(`data-${attr}`) || '';
        if (val) emitComponentEvent(this, eventName, { [field]: val });
      }));
    }

    const strictToggle = root.querySelector('input[data-layout-strict]');
    strictToggle?.addEventListener('change', () =>
      emitComponentEvent(this, SBC_EVENTS.DEVTOOLS_LAYOUT_STRICT_CHANGE, { strictBinding: readElementChecked(strictToggle) }),
    );

    const scaleInput = root.querySelector('input[data-layout-scale]');
    scaleInput?.addEventListener('input', () => {
      this._scrubbingScale = true;
      emitComponentEvent(this, SBC_EVENTS.DEVTOOLS_LAYOUT_SCALE_CHANGE, { scale01: Number(readElementValue(scaleInput, '0')) });
    });
    scaleInput?.addEventListener('change', () => {
      this._scrubbingScale = false;
      emitComponentEvent(this, SBC_EVENTS.DEVTOOLS_LAYOUT_SCALE_CHANGE, { scale01: Number(readElementValue(scaleInput, '0')) });
      this.render();
    });

    root.querySelectorAll('button[data-flag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-flag') || '';
        const currentVal = Boolean((s.flags || {})[key]);
        emitComponentEvent(this, SBC_EVENTS.DEVTOOLS_FLAG_TOGGLE, { key, value: !currentVal });
      });
    });

    restoreFocus?.();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-devtools-overlay': SbcDevToolsOverlay;
  }
}
