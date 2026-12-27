import { setControlDisabled } from '@openwebclient/ui-kit/dom-utils';
import {
  FALLBACK_WIDTH,
  clampRail,
  indexScroll,
  railBounds,
  railMaxScroll,
  railWindow,
} from './recyclerRailGeometry.ts';
import {
  bindRailInteractions,
  captureRailFocus,
  focusRail,
  type RailFocusTarget,
} from './recyclerRailInteractions.ts';
import { renderRailMarkup } from './recyclerRailMarkup.ts';
import type { RecyclerRailItem } from './types.ts';

/** Stateful virtual-window, scroll, and focus coordinator for `<sbc-recycler-rail>`. */
export class RailController {
  items: ReadonlyArray<RecyclerRailItem> = [];
  title = 'Virtualized Catalog Rail';
  width = 232;
  scroll = 0;
  reclaimed = false;
  private _start = -1;
  private _end = -1;
  private readonly _select: (id: string | null, item: RecyclerRailItem | undefined) => void;
  private readonly _host: () => number;

  constructor(
    select: (id: string | null, item: RecyclerRailItem | undefined) => void,
    host: () => number,
  ) {
    this._select = select;
    this._host = host;
  }

  select(id: string | null): void { this._select(id, this.items.find((entry) => entry.id === id)); }

  /** Renders the current virtual window and binds rail interactions. */
  render(root: ShadowRoot, focus?: RailFocusTarget | null): void {
    const preserved = focus === undefined ? captureRailFocus(root) : focus;
    const vw = this.measure(root.querySelector('.viewport'));
    const max = railMaxScroll(this.items.length, this.width, vw);
    this.scroll = clampRail(this.scroll, max);

    const win = railWindow(this.items.length, this.width, vw, this.scroll);
    const slice = !this.reclaimed && win.visibleCount > 0 ? this.items.slice(win.startIndex, win.endIndex + 1) : [];
    const bounds = railBounds(this.scroll, max);
    root.innerHTML = renderRailMarkup({ title: this.title, items: this.items, itemWidth: this.width, win, slice, reclaiming: this.reclaimed, leftDisabled: bounds.leftDisabled, rightDisabled: bounds.rightDisabled });

    this._start = win.startIndex;
    this._end = win.endIndex;
    if (this.reclaimed) return;

    bindRailInteractions(root, this);
    focusRail(root, preserved);
  }

  /** Moves the virtualized rail to a clamped scroll offset and syncs its window/controls. */
  scrollTo(root: ShadowRoot, next: number, vw: number, focus?: RailFocusTarget): void {
    const max = railMaxScroll(this.items.length, this.width, vw);
    const target = clampRail(next, max);
    if (Math.abs(target - this.scroll) < 0.5) return;
    this.scroll = target;
    this._commit(root, target, max, vw, focus);
  }

  /** Applies a relative horizontal delta, returning false when already at the requested bound. */
  scrollBy(root: ShadowRoot, delta: number, vw: number, focus?: RailFocusTarget): boolean {
    const before = this.scroll;
    this.scrollTo(root, before + delta, vw, focus);
    return this.scroll !== before;
  }

  /** Moves keyboard focus to a logical item, scrolling/re-windowing it into view. */
  focusItem(root: ShadowRoot, index: number, vw: number): void {
    const max = railMaxScroll(this.items.length, this.width, vw);
    const next = indexScroll(index, this.width, vw, this.scroll, max);
    const target: RailFocusTarget = { kind: 'card', index };
    this.scroll = next;
    this._commit(root, next, max, vw, target);
  }

  /** Resolves the measured viewport or host width, falling back to the SSR default. */
  measure(viewport: Element | null): number {
    const measured = viewport ? Number(Reflect.get(viewport, 'clientWidth')) : 0;
    if (Number.isFinite(measured) && measured > 0) return measured;
    const host = this._host();
    return Number.isFinite(host) && host > 0 ? host : FALLBACK_WIDTH;
  }

  /** Returns the logical item index nearest the current scroll anchor. */
  anchorIndex(): number {
    const total = this.items.length;
    if (total <= 0) return 0;
    const width = Math.max(1, this.width);
    return Math.min(total - 1, Math.max(0, Math.floor((this.scroll + width / 2) / width)));
  }

  private _commit(root: ShadowRoot, target: number, max: number, vw: number, focus?: RailFocusTarget): void {
    const win = railWindow(this.items.length, this.width, vw, target);
    if (win.startIndex !== this._start || win.endIndex !== this._end) {
      this.render(root, focus);
      return;
    }

    const viewport = root.querySelector('.viewport');
    if (viewport) Reflect.set(viewport, 'scrollLeft', target);
    const bounds = railBounds(target, max);
    root.querySelectorAll('.rail-nav').forEach((btn) => {
      const dir = Number(btn.getAttribute('data-scroll') || '1');
      setControlDisabled(btn, dir < 0 ? bounds.leftDisabled : bounds.rightDisabled);
    });
    if (focus) focusRail(root, focus);
  }
}
