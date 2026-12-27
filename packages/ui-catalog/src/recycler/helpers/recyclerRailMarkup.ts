import { escapeHtml, sanitizeCssUrl } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';
import type { VirtualWindow } from '../computeVirtualWindow.ts';
import type { RecyclerRailItem } from './types.ts';

const RAIL_STYLES = `${SBC_INTERACTIVE_CSS}
section{font-family:var(--sbc-font-sans);margin-top:1rem}
.head{display:flex;align-items:baseline;gap:.75rem;margin-bottom:.6rem}
h3{margin:0;font-size:1rem;color:var(--sbc-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stats{margin-inline-end:auto;font-size:.74rem;color:var(--sbc-text-muted);white-space:nowrap}
.rail-controls{display:inline-flex;gap:.35rem;flex-shrink:0}
.rail-nav{width:36px;height:36px;border-radius:50%;border:1px solid var(--sbc-border);background:var(--sbc-tint-subtle);color:var(--sbc-text-secondary);display:inline-grid;place-items:center;cursor:pointer;font-size:1.4rem}
.rail-nav:disabled{opacity:.34;cursor:default}
.viewport{overflow-x:auto;overscroll-behavior-x:contain;height:220px;padding-bottom:6px;scrollbar-width:thin;scrollbar-color:var(--sbc-border-hover) transparent;touch-action:pan-x pan-y}
.viewport:focus-visible{outline:2px solid var(--sbc-border-accent);outline-offset:2px}
.viewport::-webkit-scrollbar{height:8px}
.viewport::-webkit-scrollbar-thumb{background:var(--sbc-border-hover);border-radius:999px}
.track{position:relative;height:100%}
.window{position:absolute;top:0;display:flex;gap:12px}
.card{width:calc(var(--rail-item-width,232px) - 12px);height:198px;display:flex;flex-direction:column;text-align:start;background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:0;overflow:hidden;color:var(--sbc-text);cursor:pointer;flex-shrink:0}
.card:hover{background:var(--sbc-surface-alt);border-color:var(--sbc-border-hover)}
.thumb{position:relative;width:100%;aspect-ratio:16/9;background:linear-gradient(135deg,#181c28,#252d40);background-size:cover;background-position:center;flex-shrink:0}
.badge,.dur{position:absolute;padding:.14rem .42rem;border-radius:4px;background:rgba(8,9,13,.82);color:#f5f7fa;font-size:.66rem;font-weight:700}
.badge{top:8px;inset-inline-start:8px}
.dur{bottom:8px;inset-inline-end:8px}
.info{padding:.55rem .7rem;display:grid;gap:.18rem;min-width:0}
.title{font-weight:700;font-size:.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{font-size:.72rem;color:var(--sbc-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;

/** Inputs required to render one deterministic virtualized rail snapshot. */
export interface RailMarkupOptions {
  readonly title: string;
  readonly items: ReadonlyArray<RecyclerRailItem>;
  readonly itemWidth: number;
  readonly win: VirtualWindow;
  readonly slice: ReadonlyArray<RecyclerRailItem>;
  readonly reclaiming: boolean;
  readonly leftDisabled: boolean;
  readonly rightDisabled: boolean;
}

function renderNavButton(dir: -1 | 1, safeTitle: string, disabled: boolean): string {
  const side = dir < 0 ? 'left' : 'right';
  const glyph = dir < 0 ? '\u2039' : '\u203A';
  const disabledAttrs = disabled ? ' disabled aria-disabled="true"' : '';
  return `<button type="button" class="rail-nav" data-scroll="${dir}" aria-controls="recycler-rail-viewport" aria-label="Scroll ${safeTitle} ${side}"${disabledAttrs}>${glyph}</button>`;
}

function renderCardHtml(item: RecyclerRailItem, index: number): string {
  const art = sanitizeCssUrl(item.posterUrl || (typeof item.backdropUrl === 'string' ? item.backdropUrl : ''));
  const thumbStyle = art ? `background-image:url('${art}');` : '';
  const dur = item.durationLabel ? `<span class="dur">${escapeHtml(item.durationLabel)}</span>` : '';
  const yearPart = typeof item.year === 'number' && item.year > 0 ? ` · ${item.year}` : '';
  return `<button type="button" class="card" data-focusable="true" data-id="${escapeHtml(item.id)}" data-index="${index}"><div class="thumb" style="${thumbStyle}"><span class="badge">${escapeHtml(item.kind || 'MEDIA')}</span>${dur}</div><div class="info"><div class="title">${escapeHtml(item.title)}</div><div class="meta">${escapeHtml(item.rating || 'NR')}${escapeHtml(yearPart)}</div></div></button>`;
}

/** Renders the complete shadow-root markup for `<sbc-recycler-rail>`. */
export function renderRailMarkup(options: RailMarkupOptions): string {
  const { title: rawTitle, items, itemWidth, win, slice, reclaiming, leftDisabled, rightDisabled } = options;
  const safeTitle = escapeHtml(rawTitle);
  const mountedCount = reclaiming ? 0 : slice.length;
  const cards = reclaiming ? '' : slice.map((item, offset) => renderCardHtml(item, win.startIndex + offset)).join('');
  return `<style>${RAIL_STYLES}</style><section style="--rail-item-width:${itemWidth}px"><div class="head"><h3>${safeTitle}</h3><span class="stats">Mounted ${mountedCount} / ${items.length} nodes${reclaiming ? ' (reclaimed)' : ''}</span><div class="rail-controls">${renderNavButton(-1, safeTitle, leftDisabled)}${renderNavButton(1, safeTitle, rightDisabled)}</div></div><div class="viewport" id="recycler-rail-viewport" role="region" aria-label="${safeTitle}" tabindex="0"><div class="track" style="width:${win.totalWidthPx}px"><div class="window" style="inset-inline-start:${win.offsetPx}px">${cards}</div></div></div></section>`;
}
