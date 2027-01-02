import { SBC_EVENTS } from '@openwebclient/ui-tokens';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { CHROME_LABEL_KEY, resolveChromeCopy } from '../chrome/chromeCopy.ts';
import { getGlossaryDictionary } from './bindGlossaryTooltips.ts';
import type { GlossaryDictionary } from './types.ts';

const GLOSSARY_PANEL_STYLES = ':host{display:block;width:100%;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}.panel{border-radius:var(--sbc-radius-lg,14px);background:var(--sbc-surface,rgba(20,22,29,.88));border:1px solid var(--sbc-border,rgba(255,255,255,.08));box-shadow:var(--sbc-rim,inset 0 1px 0 rgba(255,255,255,.06))}.head{list-style:none;min-height:44px;padding:.75rem 1.1rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.65rem;cursor:pointer;user-select:none}.head::-webkit-details-marker{display:none}.head:focus-visible{outline:2px solid var(--sbc-border-accent,#fff);outline-offset:-2px;border-radius:var(--sbc-radius-lg,14px)}.lead{display:flex;flex-wrap:wrap;align-items:baseline;gap:.45rem .75rem;min-width:0}.title{font-size:.86rem;font-weight:800;letter-spacing:-.01em}.meta,.cat,.exp{color:var(--sbc-text-muted,#8b93a4)}.meta{font-size:.76rem;overflow:hidden;text-overflow:ellipsis}.chip{flex:none;font-size:.72rem;font-weight:700;padding:.24rem .68rem;border-radius:999px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));background:var(--sbc-surface-elevated,rgba(255,255,255,.05))}.grid{padding:0 1.1rem 1.1rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:.65rem}.item{padding:.7rem .85rem;border-radius:10px;background:var(--sbc-surface-elevated,rgba(255,255,255,.03));border:1px solid var(--sbc-border,rgba(255,255,255,.08));display:grid;gap:.24rem;align-content:start}.item-head{display:flex;align-items:baseline;justify-content:space-between;gap:.4rem}.term{font-size:.84rem;font-weight:800}.cat{font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em}.exp{font-size:.72rem}.def{margin:0;font-size:.78rem;line-height:1.45;color:var(--sbc-text-secondary,#cbd2dc)}@media (forced-colors:active){.panel,.item,.chip{border:1px solid CanvasText}}';

/** Collapsible bottom-of-page canonical glossary reference panel (`<sbc-glossary-panel>`). */
export class SbcGlossaryPanel extends BaseElement {
  static observedAttributes = ['heading', 'expanded'];

  private _dictionary: GlossaryDictionary | null = null;
  private _heading = resolveChromeCopy(CHROME_LABEL_KEY.GLOSSARY_HEADING);
  private _expanded = false;

  get dictionary(): GlossaryDictionary | null { return this._dictionary; }
  set dictionary(dict: GlossaryDictionary | null) { this._dictionary = dict; this.render(); }
  get heading(): string { return this.getAttribute?.('heading') || this._heading; }
  set heading(val: string) { this._heading = String(val || resolveChromeCopy(CHROME_LABEL_KEY.GLOSSARY_HEADING)); this.render(); }
  get expanded(): boolean { return this._expanded; }
  set expanded(val: boolean) {
    const next = Boolean(val);
    if (next !== this._expanded) { this._expanded = next; this.render(); }
  }

  connectedCallback(): void {
    if (this.hasAttribute?.('expanded')) this._expanded = true;
    this.render();
  }

  attributeChangedCallback(name: string, _prev: string | null, next: string | null): void {
    if (name === 'expanded') this._expanded = next !== null && next !== 'false';
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const entries = Object.values(this._dictionary ?? getGlossaryDictionary());
    const preview = entries.slice(0, 4).map((e) => e.term).join(', ');
    const meta = entries.length > 0 ? `${entries.length} terms · ${preview}${entries.length > 4 ? '…' : ''}` : resolveChromeCopy(CHROME_LABEL_KEY.GLOSSARY_NO_TERMS);

    const cards = entries.map((entry) => `<article class="item"><div class="item-head"><strong class="term">${escapeHtml(entry.term)}</strong>${entry.category ? `<span class="cat">${escapeHtml(entry.category)}</span>` : ''}</div>${entry.formalExpansion ? `<span class="exp">${escapeHtml(entry.formalExpansion)}</span>` : ''}<p class="def">${escapeHtml(entry.definition)}</p></article>`).join('');

    root.innerHTML = `<style>${GLOSSARY_PANEL_STYLES}</style><details class="panel" data-glossary-skip="true"${this._expanded ? ' open' : ''}><summary class="head"><span class="lead"><strong class="title">${escapeHtml(this.heading)}</strong><span class="meta">${escapeHtml(meta)}</span></span><span class="chip" data-glossary-chip>${escapeHtml(resolveChromeCopy(this._expanded ? CHROME_LABEL_KEY.GLOSSARY_COLLAPSE : CHROME_LABEL_KEY.GLOSSARY_EXPAND))}</span></summary><div class="grid">${cards}</div></details>`;

    const details = root.querySelector('details');
    details?.addEventListener('toggle', () => {
      const next = Boolean(Reflect.get(details, 'open'));
      if (next === this._expanded) return;

      this._expanded = next;
      const chip = root.querySelector('[data-glossary-chip]');
      if (chip) chip.textContent = resolveChromeCopy(next ? CHROME_LABEL_KEY.GLOSSARY_COLLAPSE : CHROME_LABEL_KEY.GLOSSARY_EXPAND);
      emitComponentEvent(this, SBC_EVENTS.GLOSSARY_PANEL_TOGGLE, { expanded: this._expanded });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-glossary-panel': SbcGlossaryPanel;
  }
}
