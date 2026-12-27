import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  readRecordNumber,
} from '@openwebclient/ui-kit/dom-utils';
import { RailController } from './helpers/recyclerRailController.ts';
import type { RecyclerRailItem } from './helpers/types.ts';

export type { RecyclerRailItem } from './helpers/types.ts';

/** Virtualized horizontal catalog rail with scroll controls, wheel, and keyboard support. */
export class SbcRecyclerRail extends BaseElement {
  private readonly _r = new RailController(
    (id, item) => emitComponentEvent(this, 'sbc-select-item', { id, item }),
    () => readRecordNumber(this, 'clientWidth') ?? 0,
  );
  private _unobserve: (() => void) | null = null;

  set titleText(val: string | null | undefined) {
    this._r.title = val || 'Virtualized Catalog Rail';
    this.render();
  }

  set items(list: ReadonlyArray<RecyclerRailItem> | null | undefined) {
    this._r.items = Array.isArray(list) ? list : [];
    this.render();
  }

  set itemWidth(px: number) {
    this._r.width = Math.max(120, Number(px) || 212);
    this.render();
  }

  connectedCallback(): void {
    this._unobserve?.();
    this._unobserve = getDefaultViewportReclaimer().observe(this, {
      isPinned: () => Boolean(this.shadowRoot?.activeElement),
      onEnter: () => {
        if (!this._r.reclaimed) return;
        this._r.reclaimed = false;
        this.render();
      },
      onLeave: () => {
        if (this._r.reclaimed || this._r.items.length === 0) return;
        this._r.reclaimed = true;
        this.render();
      },
    });
    this.render();
  }

  override disconnectedCallback(): void {
    this._unobserve?.();
    this._unobserve = null;
    this._r.reclaimed = false;
    super.disconnectedCallback();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (root) this._r.render(root);
  }
}
