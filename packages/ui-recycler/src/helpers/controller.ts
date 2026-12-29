import { escapeHtml, sanitizeCssUrl, setControlDisabled } from '@openwebclient/ui-kit/dom-utils';
import { computeVirtualWindow, type VirtualWindow } from '../computeVirtualWindow.ts';
import { bind, focus, type Focus } from './interactions.ts';
import type { RecyclerRailItem } from './types.ts';

const clamp = (v: number, max: number): number => Math.min(Math.max(0, v), max);
const CSS = `:host{display:block;max-width:100%}
section{font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);margin-top:1.5rem}
.row-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:.55rem;gap:.75rem}
h3{margin:0;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.12rem;font-weight:700;color:var(--sbc-text,#f5f7fa);letter-spacing:-.015em}
.row-meta{display:inline-flex;align-items:center;gap:.55rem}
.count{font-size:.74rem;font-weight:600;color:var(--sbc-text-muted,#8b93a4);font-variant-numeric:tabular-nums}
.rail-controls{display:inline-flex;gap:.35rem}
.rail-nav{width:36px;height:36px;border-radius:999px;border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-tint-subtle,rgba(255,255,255,.06));color:var(--sbc-text-secondary,#cbd2dc);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.rail-nav:disabled{opacity:.34}
.viewport{overflow-x:auto;height:220px;scrollbar-width:thin;touch-action:pan-x pan-y}
.viewport::-webkit-scrollbar{height:8px}
.viewport::-webkit-scrollbar-thumb{background:var(--sbc-border-hover)}
.track{position:relative;height:100%}
.window{position:absolute;top:0;display:flex;gap:12px}
.card{width:calc(var(--rail-item-width) - 12px);height:198px;flex-shrink:0;position:relative;border-radius:var(--sbc-radius-md,10px);background:var(--sbc-surface-deep,#0e1017);border:1px solid var(--sbc-border,rgba(255,255,255,.1));color:var(--sbc-text,#f5f7fa);overflow:hidden;cursor:pointer}
.dur{top:auto;bottom:8px}
.info{position:static}`;

const cardHtml = (it: RecyclerRailItem, i: number): string => {
  const art = sanitizeCssUrl(it.posterUrl || it.backdropUrl);
  const dur = it.durationLabel ? `<span class="dur">${escapeHtml(it.durationLabel)}</span>` : '';
  const year = typeof it.year === 'number' && it.year > 0 ? ` · ${it.year}` : '';
  return `<button type="button" class="card" data-id="${escapeHtml(it.id)}" data-index="${i}"><div class="thumb"${art ? ` style="background-image:url('${art}');"` : ''}><span class="kind badge">${escapeHtml(it.kind || 'MEDIA')}</span>${dur}</div><div class="info"><div class="title">${escapeHtml(it.title)}</div><div class="meta">${escapeHtml(it.rating || 'NR')}${year}</div></div></button>`;
};

const renderMarkup = (root: ShadowRoot, c: Rail, win: VirtualWindow, s: ReadonlyArray<RecyclerRailItem>, l: boolean, r: boolean): void => {
  const safe = escapeHtml(c.t);
  const nav = (d: -1 | 1, off: boolean): string =>
    `<button type="button" class="rail-nav" data-scroll="${d}" aria-controls="recycler-rail-viewport" aria-label="Scroll ${safe} ${d < 0 ? 'left' : 'right'}"${off ? ' disabled aria-disabled="true"' : ''}>${d < 0 ? '\u2039' : '\u203A'}</button>`;
  const count = c.k ? 0 : s.length;
  const cards = c.k ? '' : s.map((item, i) => cardHtml(item, win.startIndex + i)).join('');
  root.innerHTML = `<style>${CSS}</style><section style="--rail-item-width:${c.w}px"><div class="row-head"><h3>${safe}</h3><div class="row-meta"><span class="count stats">Mounted ${count} / ${c.it.length} nodes${c.k ? ' (reclaimed)' : ''}</span><div class="rail-controls">${nav(-1, l)}${nav(1, r)}</div></div></div><div class="viewport" id="recycler-rail-viewport" role="region" aria-label="${safe}" tabindex="0"><div class="track" style="width:${win.totalWidthPx}px"><div class="window" style="inset-inline-start:${win.offsetPx}px">${cards}</div></div></div></section>`;
};

/** Stateful virtual-window, scroll, and focus coordinator for `<sbc-recycler-rail>`. */
export class Rail {
  it: ReadonlyArray<RecyclerRailItem> = [];
  t = 'Virtualized Catalog Rail';
  w = 232;
  x = 0;
  k = false;
  private _a = -1;
  private _b = -1;
  private readonly _e: (id: string | null, item: RecyclerRailItem | undefined) => void;
  private readonly _h: () => number;

  constructor(emit: (id: string | null, item: RecyclerRailItem | undefined) => void, host: () => number) {
    this._e = emit;
    this._h = host;
  }

  p(id: string | null): void { this._e(id, this.it.find((e) => e.id === id)); }

  draw(root: ShadowRoot, f?: Focus | null): void {
    const keep = f ?? null;
    const vw = this.vw();
    const max = this._m(vw);
    this.x = clamp(this.x, max);
    const win = this._w(vw, this.x);
    const slice = !this.k && win.visibleCount > 0 ? this.it.slice(win.startIndex, win.endIndex + 1) : [];

    const left = max <= 0.5 || this.x <= 0.5;
    const right = max <= 0.5 || this.x >= max - 0.5;
    renderMarkup(root, this, win, slice, left, right);
    this._a = win.startIndex;
    this._b = win.endIndex;
    if (this.k) return;

    bind(root, this);
    focus(root, keep);
  }

  to(root: ShadowRoot, next: number, vw: number, f?: Focus): boolean {
    const max = this._m(vw);
    const target = clamp(next, max);
    if (Math.abs(target - this.x) < 0.5) return false;
    this.x = target;
    this._s(root, target, max, vw, f);
    return true;
  }

  foc(root: ShadowRoot, index: number, vw: number): void {
    const max = this._m(vw);
    const s = index * this.w;
    const raw = s < this.x ? s : s + this.w > this.x + vw ? s + this.w - vw : this.x;
    this.x = clamp(raw, max);
    this._s(root, this.x, max, vw, { k: 'c', i: index });
  }

  vw(): number { return this._h() || 1080; }

  at(): number {
    const total = this.it.length;
    const w = Math.max(1, this.w);
    return total ? Math.min(total - 1, Math.max(0, Math.floor((this.x + w / 2) / w))) : 0;
  }

  private _m(vw: number): number { return Math.max(0, this.it.length * this.w - vw); }

  private _w(vw: number, x: number) {
    return computeVirtualWindow({ totalItems: this.it.length, itemSize: this.w, viewportSize: vw, scrollOffset: x, overscan: 2 });
  }

  private _s(root: ShadowRoot, target: number, max: number, vw: number, f?: Focus): void {
    const win = this._w(vw, target);
    if (win.startIndex !== this._a || win.endIndex !== this._b) {
      this.draw(root, f);
      return;
    }

    const vp = root.querySelector('.viewport');
    if (vp) Reflect.set(vp, 'scrollLeft', target);
    const left = max <= 0.5 || target <= 0.5;
    const right = max <= 0.5 || target >= max - 0.5;
    root.querySelectorAll('.rail-nav').forEach((btn) => {
      setControlDisabled(btn, Number(btn.getAttribute('data-scroll')) < 0 ? left : right);
    });
    if (f) focus(root, f);
  }
}
