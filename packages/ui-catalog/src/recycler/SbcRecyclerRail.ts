import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { Rail } from './helpers/controller.ts';

/** Catalog card item rendered inside a virtualized `SbcRecyclerRail` window. */
export interface RecyclerRailItem {
  id: string;
  title: string;
  kind?: string;
  rating?: string;
  year?: number | null;
  durationLabel?: string;
  posterUrl?: string;
  backdropUrl?: string;
  [key: string]: unknown;
}

/** Virtualized horizontal catalog rail with scroll controls, wheel, and keyboard support. */
export class SbcRecyclerRail extends BaseElement {
  private readonly _r = new Rail(
    (id, item) => emitComponentEvent(this, 'sbc-select-item', { id, item }),
    () => this.clientWidth || 0,
  );
  private _unobserve: (() => void) | null = null;

  set titleText(val: string | null | undefined) {
    this._r.t = val || 'Virtualized Catalog Rail';
    this.render();
  }

  set items(list: ReadonlyArray<RecyclerRailItem> | null | undefined) {
    this._r.it = Array.isArray(list) ? list : [];
    this.render();
  }

  set itemWidth(px: number) {
    this._r.w = Math.max(120, Number(px) || 212);
    this.render();
  }

  connectedCallback(): void {
    this._unobserve?.();
    this._unobserve = getDefaultViewportReclaimer().observe(this, {
      isPinned: () => Boolean(this.shadowRoot?.activeElement),
      onEnter: () => {
        if (!this._r.k) return;
        this._r.k = false;
        this.render();
      },
      onLeave: () => {
        if (this._r.k || this._r.it.length === 0) return;
        this._r.k = true;
        this.render();
      },
    });
    this.render();
  }

  override disconnectedCallback(): void {
    this._unobserve?.();
    this._unobserve = null;
    this._r.k = false;
    super.disconnectedCallback();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (root) this._r.draw(root);
  }
}
