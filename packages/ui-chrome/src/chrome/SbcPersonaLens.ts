import { SBC_EVENTS } from '@openwebclient/ui-tokens';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { PERSONA_LENS_STYLES, buildPersonaLensHtml, patchPersonaLensDom } from './personaLensDom.ts';
import { CHROME_LABEL_KEY, resolveChromeCopy } from './chromeCopy.ts';
import type { PersonaLensEntry } from './types.ts';

/** Collapsible multi-perspective stakeholder role switcher Custom Element (`<sbc-persona-lens>`). */
export class SbcPersonaLens extends BaseElement {
  static observedAttributes = ['expanded'];

  private _entries: ReadonlyArray<PersonaLensEntry> = [];
  private _activeRole = '';
  private _eyebrow = resolveChromeCopy(CHROME_LABEL_KEY.PERSONA_EYEBROW);
  private _heading = resolveChromeCopy(CHROME_LABEL_KEY.PERSONA_HEADING);
  private _expanded = false;
  private _collapsible = true;
  private _mountedSignature: string | null = null;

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

  override disconnectedCallback(): void {
    this._mountedSignature = null;
    super.disconnectedCallback();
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
    emitComponentEvent(this, SBC_EVENTS.PERSONA_CHANGE, { roleId: entry.id, entry });
    return true;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const active = this._entries.find((e) => e.id === this._activeRole) ?? this._entries[0];
    if (!active) {
      this._mountedSignature = null;
      root.innerHTML = `<style>${PERSONA_LENS_STYLES}</style>`;
      return;
    }

    const signature = this._entries.map((role) => role.id).join('\0');
    const state = {
      entries: this._entries,
      active,
      eyebrow: this._eyebrow,
      heading: this._heading,
      isOpen: !this._collapsible || this._expanded,
    };

    if (this._mountedSignature !== signature) {
      root.innerHTML = buildPersonaLensHtml(state);
      this._mountedSignature = signature;
      this._bindEvents(root);
      return;
    }

    patchPersonaLensDom(root, state);
  }

  private _bindEvents(root: ShadowRoot): void {
    const details = root.querySelector('details');
    details?.addEventListener('toggle', () => {
      const isOpenProp = 'open' in details && typeof details.open === 'boolean' ? details.open : details.hasAttribute('open');
      if (!this._collapsible) {
        details.setAttribute('open', '');
        if ('open' in details && typeof details.open === 'boolean') details.open = true;
        return;
      }
      if (isOpenProp === this._expanded) return;

      this._expanded = isOpenProp;
      const chip = root.querySelector('[data-lens-chip]');
      if (chip) chip.textContent = resolveChromeCopy(isOpenProp ? CHROME_LABEL_KEY.PERSONA_COLLAPSE : CHROME_LABEL_KEY.PERSONA_EXPAND);
      emitComponentEvent(this, SBC_EVENTS.PERSONA_TOGGLE, { expanded: this._expanded });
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
