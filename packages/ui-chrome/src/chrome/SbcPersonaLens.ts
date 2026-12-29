import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import type { PersonaLensEntry } from './types.ts';

const PERSONA_LENS_STYLES = ':host{display:block;width:100%;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}.card{border-radius:var(--sbc-radius-lg,14px);background:var(--sbc-surface,rgba(20,22,29,.88));border:1px solid var(--sbc-border,rgba(255,255,255,.08));box-shadow:var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.06))}.lens-summary{list-style:none;min-height:44px;padding:.72rem 1.15rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6rem;cursor:pointer;user-select:none}.lens-summary::-webkit-details-marker{display:none}.lens-summary:focus-visible{outline:2px solid var(--sbc-border-accent,#fff);outline-offset:-2px;border-radius:var(--sbc-radius-lg,14px)}.sum-lead{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem .65rem;min-width:0;flex:1}.eyebrow{font-size:.68rem;font-weight:800;letter-spacing:.11em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4);white-space:nowrap}.role-pill,.pill.active{background:var(--sbc-text,#fff);color:var(--sbc-canvas,#0b0c10)}.role-pill{font-size:.72rem;font-weight:800;padding:.2rem .6rem;border-radius:999px;white-space:nowrap}.preview{font-size:.82rem;font-weight:600;color:var(--sbc-text-secondary,#cbd2dc);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 220px}.chip,.pill{border-radius:var(--sbc-radius-pill,999px);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));background:var(--sbc-surface-elevated,rgba(255,255,255,.05));color:var(--sbc-text,#f5f7fa);font-weight:700}.chip{flex:none;font-size:.72rem;padding:.24rem .68rem}.panel-inner{padding:.2rem 1.15rem 1.2rem;display:grid;gap:.9rem;border-top:1px solid var(--sbc-border,rgba(255,255,255,.08))}.head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;padding-top:.75rem}.heading{margin:0;font-size:1.05rem;font-weight:800;letter-spacing:-.02em}.tabs{display:flex;flex-wrap:wrap;gap:.45rem}.pill{min-height:40px;padding:.42rem .88rem;font:.82rem inherit;font-weight:700;cursor:pointer;touch-action:manipulation}.pill.active{border-color:var(--sbc-text,#fff)}.pill:hover,.pill:focus-visible{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px #fff);outline:none}.body{display:grid;gap:.8rem}.title{margin:0;font-size:.98rem;font-weight:700}.summary{margin:0;font-size:.86rem;color:var(--sbc-text-secondary,#cbd2dc);max-width:72ch;line-height:1.55}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:.6rem}.metric{padding:.6rem .78rem;border-radius:10px;background:var(--sbc-surface-elevated,rgba(255,255,255,.03));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-variant-numeric:tabular-nums}.metric b{display:block;font-size:.66rem;text-transform:uppercase;letter-spacing:.07em;color:var(--sbc-text-muted,#8b93a4);margin-bottom:.18rem}.metric span{font-size:.84rem;font-weight:700}.list{margin:0;padding-inline-start:1.15rem;display:grid;gap:.32rem;font-size:.82rem;color:var(--sbc-text-secondary,#cbd2dc)}@media (forced-colors:active){.card,.pill,.metric,.chip{border:1px solid CanvasText}}';

/** Collapsible multi-perspective stakeholder role switcher Custom Element (`<sbc-persona-lens>`). */
export class SbcPersonaLens extends BaseElement {
  static observedAttributes = ['expanded'];

  private _entries: ReadonlyArray<PersonaLensEntry> = [];
  private _activeRole = '';
  private _eyebrow = '6-Role Stakeholder Deep Dive';
  private _heading = 'Evaluate OpenClient By Role';
  private _expanded = false;
  private _collapsible = true;

  get entries(): ReadonlyArray<PersonaLensEntry> { return this._entries; }
  set entries(val: ReadonlyArray<PersonaLensEntry>) {
    this._entries = Array.isArray(val) ? [...val] : [];
    if (!this._entries.some((e) => e.id === this._activeRole)) this._activeRole = this._entries[0]?.id ?? '';
    this.render();
  }
  get activeRole(): string { return this._activeRole; }
  set activeRole(val: string) { this.selectRole(val); }
  get eyebrow(): string { return this._eyebrow; }
  set eyebrow(val: string) { this._eyebrow = String(val || ''); this.render(); }
  get heading(): string { return this._heading; }
  set heading(val: string) { this._heading = String(val || ''); this.render(); }
  get collapsible(): boolean { return this._collapsible; }
  set collapsible(val: boolean) {
    this._collapsible = Boolean(val);
    if (!this._collapsible) this._expanded = true;
    this.render();
  }
  get expanded(): boolean { return this._expanded; }
  set expanded(val: boolean) {
    const next = this._collapsible ? Boolean(val) : true;
    if (next !== this._expanded) { this._expanded = next; this.render(); }
  }

  connectedCallback(): void {
    if (this.hasAttribute?.('expanded')) this._expanded = true;
    this.render();
  }

  attributeChangedCallback(name: string, _prev: string | null, next: string | null): void {
    if (name === 'expanded') {
      this._expanded = !this._collapsible || (next !== null && next !== 'false');
      this.render();
    }
  }

  /** Returns the currently active role ID. */
  getActiveRole(): string { return this._activeRole; }

  /** Switches the active persona panel and emits `sbc-persona-change` when the role changes. */
  selectRole(roleId: string): boolean {
    const entry = this._entries.find((e) => e.id === roleId);
    if (!entry || entry.id === this._activeRole) return false;
    this._activeRole = entry.id;
    this.render();
    emitComponentEvent(this, 'sbc-persona-change', { roleId: entry.id, entry });
    return true;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const active = this._entries.find((e) => e.id === this._activeRole) ?? this._entries[0];
    if (!active) { root.innerHTML = `<style>${PERSONA_LENS_STYLES}</style>`; return; }

    const isOpen = !this._collapsible || this._expanded;
    const tabs = this._entries.map((role) => `<button type="button" role="tab" class="pill${role.id === active.id ? ' active' : ''}" aria-selected="${role.id === active.id ? 'true' : 'false'}" data-role-tab="${escapeHtml(role.id)}">${escapeHtml(role.label)}</button>`).join('');
    const metrics = active.metrics.map((metric) => `<div class="metric"><b>${escapeHtml(metric.label)}</b><span>${escapeHtml(metric.value)}</span></div>`).join('');
    const highlights = active.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('');

    root.innerHTML = `<style>${PERSONA_LENS_STYLES}</style><details class="card" data-glossary-skip="true"${isOpen ? ' open' : ''}><summary class="lens-summary"><span class="sum-lead"><span class="eyebrow">${escapeHtml(this._eyebrow)}</span><span class="role-pill">${escapeHtml(active.label)}</span><span class="preview">${escapeHtml(active.headline)}</span></span><span class="chip" data-lens-chip>${isOpen ? 'Click to Collapse' : 'Click to Expand'}</span></summary><div class="panel-inner"><div class="head"><h2 class="heading">${escapeHtml(this._heading)}</h2><div class="tabs" role="tablist" aria-label="Role perspective switcher">${tabs}</div></div><div class="body" role="tabpanel"><h3 class="title">${escapeHtml(active.headline)}</h3><p class="summary">${escapeHtml(active.summary)}</p><div class="metrics">${metrics}</div><ul class="list">${highlights}</ul></div></div></details>`;

    const details = root.querySelector('details');
    details?.addEventListener('toggle', () => {
      const isOpenProp = Boolean(Reflect.get(details, 'open'));
      if (!this._collapsible) { Reflect.set(details, 'open', true); return; }
      if (isOpenProp === this._expanded) return;

      this._expanded = isOpenProp;
      const chip = root.querySelector('[data-lens-chip]');
      if (chip) chip.textContent = isOpenProp ? 'Click to Collapse' : 'Click to Expand';
      emitComponentEvent(this, 'sbc-persona-toggle', { expanded: this._expanded });
    });

    root.querySelectorAll('button[data-role-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { const id = btn.getAttribute('data-role-tab'); if (id) this.selectRole(id); });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-persona-lens': SbcPersonaLens;
  }
}
