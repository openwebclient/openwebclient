import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '../domUtils.ts';
import type { PersonaLensEntry } from './types.ts';

const PERSONA_LENS_STYLES = `
:host{display:block;width:100%;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}
.card{padding:1.35rem 1.5rem;border-radius:var(--sbc-radius-lg,14px);background:var(--sbc-surface,rgba(20,22,29,.88));border:1px solid var(--sbc-border,rgba(255,255,255,.08));box-shadow:var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.06));display:grid;gap:1rem}
.head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.85rem}
.eyebrow{font-size:.7rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--sbc-text-muted,#8b93a4)}
.heading{margin:.18rem 0 0;font-size:1.15rem;font-weight:800;letter-spacing:-.02em;color:var(--sbc-text,#f5f7fa)}
.tabs{display:flex;flex-wrap:wrap;gap:.5rem}
.pill{min-height:40px;padding:.45rem .92rem;border-radius:var(--sbc-radius-pill,999px);border:1px solid var(--sbc-border,rgba(255,255,255,.14));background:var(--sbc-surface-elevated,rgba(255,255,255,.04));color:var(--sbc-text,#f5f7fa);font:700 .84rem inherit;cursor:pointer;touch-action:manipulation}
.pill.active{background:var(--sbc-text,#fff);color:var(--sbc-canvas,#0b0c10);border-color:var(--sbc-text,#fff)}
.pill:hover,.pill:focus-visible{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px #fff);outline:none}
.body{display:grid;gap:.85rem}
.title{margin:0;font-size:1rem;font-weight:700;color:var(--sbc-text,#f5f7fa)}
.summary{margin:0;font-size:.88rem;color:var(--sbc-text-secondary,#cbd2dc);max-width:72ch;line-height:1.55}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:.65rem}
.metric{padding:.65rem .8rem;border-radius:10px;background:var(--sbc-surface-elevated,rgba(255,255,255,.03));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-variant-numeric:tabular-nums}
.metric b{display:block;font-size:.68rem;text-transform:uppercase;letter-spacing:.07em;color:var(--sbc-text-muted,#8b93a4);margin-bottom:.2rem}
.metric span{font-size:.86rem;font-weight:700;color:var(--sbc-text,#f5f7fa)}
.list{margin:0;padding-inline-start:1.15rem;display:grid;gap:.35rem;font-size:.84rem;color:var(--sbc-text-secondary,#cbd2dc)}
@media (forced-colors:active){.card,.pill,.metric{border:1px solid CanvasText}}
`;

/** Configurable multi-perspective stakeholder role switcher Custom Element (`<sbc-persona-lens>`). */
export class SbcPersonaLens extends BaseElement {
  private _entries: ReadonlyArray<PersonaLensEntry> = [];
  private _activeRole = '';
  private _eyebrow = '6-Role Stakeholder Deep Dive';
  private _heading = 'Evaluate OpenClient By Role';

  get entries(): ReadonlyArray<PersonaLensEntry> { return this._entries; }
  set entries(val: ReadonlyArray<PersonaLensEntry>) {
    this._entries = Array.isArray(val) ? [...val] : [];
    if (!this._entries.some((e) => e.id === this._activeRole)) {
      this._activeRole = this._entries[0]?.id ?? '';
    }
    this.render();
  }
  get activeRole(): string { return this._activeRole; }
  set activeRole(val: string) { this.selectRole(val); }
  get eyebrow(): string { return this._eyebrow; }
  set eyebrow(val: string) { this._eyebrow = String(val || ''); this.render(); }
  get heading(): string { return this._heading; }
  set heading(val: string) { this._heading = String(val || ''); this.render(); }

  connectedCallback(): void {
    this.render();
  }

  /** Returns the currently active role ID. */
  getActiveRole(): string {
    return this._activeRole;
  }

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

    const tabs = this._entries.map(
      (r) => `<button type="button" role="tab" class="pill${r.id === active.id ? ' active' : ''}" aria-selected="${r.id === active.id ? 'true' : 'false'}" data-role-tab="${escapeHtml(r.id)}">${escapeHtml(r.label)}</button>`,
    ).join('');

    const metrics = active.metrics
      .map((m) => `<div class="metric"><b>${escapeHtml(m.label)}</b><span>${escapeHtml(m.value)}</span></div>`)
      .join('');
    const highlights = active.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('');

    root.innerHTML = `<style>${PERSONA_LENS_STYLES}</style><section class="card" aria-label="${escapeHtml(this._eyebrow)}"><div class="head"><div><span class="eyebrow">${escapeHtml(this._eyebrow)}</span><h2 class="heading">${escapeHtml(this._heading)}</h2></div><div class="tabs" role="tablist" aria-label="Role perspective switcher">${tabs}</div></div><div class="body" role="tabpanel"><h3 class="title">${escapeHtml(active.headline)}</h3><p class="summary">${escapeHtml(active.summary)}</p><div class="metrics">${metrics}</div><ul class="list">${highlights}</ul></div></section>`;

    root.querySelectorAll('button[data-role-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-role-tab');
        if (next) this.selectRole(next);
      });
    });
  }
}
