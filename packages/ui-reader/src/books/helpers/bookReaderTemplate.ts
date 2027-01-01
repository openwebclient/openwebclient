import { escapeHtml, tComponent } from '@openwebclient/ui-kit/dom-utils';
import { renderReaderPagesHtml, type BookReaderState } from './bookReaderHelpers.ts';
import {
  DEFAULT_READER_LABELS,
  READER_LABEL_KEY,
  resolveReaderLabel,
  type ReaderLabelKey,
  type ReaderLabelTranslator,
} from './readerLabels.ts';

/** Renders the Viz-style full-theater CSS and HTML markup for `<sbc-book-reader>`. */
export const renderBookReaderTemplate = (st: BookReaderState, t?: ReaderLabelTranslator): string => {
  const lbl = (key: ReaderLabelKey): string => escapeHtml(resolveReaderLabel(key, t));
  const total = Math.max(1, st.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, st.currentPage ?? 0));
  const zoom = Math.max(50, Math.min(250, st.zoomPct ?? 100));
  const dir = st.readingDirection === 'rtl' ? 'rtl' : 'ltr';

  const mode = st.readingMode ?? 'single';
  const fitMode = st.fitMode ?? 'height';
  const hudVisible = st.hudVisible !== false;

  const chapters = st.chapters ?? [];
  const currentChIdx = st.chapterId ? chapters.findIndex((c) => c.id === st.chapterId) : -1;
  const hasPrevChapter = currentChIdx > 0;
  const hasNextChapter = currentChIdx >= 0 && currentChIdx + 1 < chapters.length;
  const isLastPage = pageIdx >= total - 1;
  const pct = Math.round(((pageIdx + 1) / total) * 100);

  const seriesLabel = st.seriesTitle || st.title || resolveReaderLabel(READER_LABEL_KEY.DEFAULT_SERIES, t);
  const chapterLabel = st.chapterTitle || (st.seriesTitle ? st.title : '');
  const chapterOptions = chapters
    .map((ch) => `<option value="${escapeHtml(ch.id)}"${ch.id === st.chapterId ? ' selected' : ''}>${escapeHtml(ch.title)}</option>`)
    .join('');

  const imgFitCss = fitMode === 'height'
    ? 'max-height:calc(100vh - 8.5rem);max-width:100%;width:auto;height:auto;object-fit:contain'
    : fitMode === 'width'
      ? 'width:min(100%,960px);height:auto;max-height:none'
      : `width:min(100%,${Math.round(8 * zoom)}px);height:auto`;

  const readerAria = t?.(READER_LABEL_KEY.READER_ARIA) ?? tComponent(READER_LABEL_KEY.READER_ARIA, DEFAULT_READER_LABELS[READER_LABEL_KEY.READER_ARIA]);
  const fitLabel = fitMode === 'width'
    ? lbl(READER_LABEL_KEY.FIT_WIDTH)
    : fitMode === 'custom'
      ? `${zoom}%`
      : lbl(READER_LABEL_KEY.FIT_HEIGHT);

  return `<style>:host{display:block;width:100%}.reader{position:relative;background:#09090b;color:#f4f4f5;font-family:var(--sbc-font-sans,system-ui,sans-serif);min-height:min(82vh,840px);display:flex;flex-direction:column;justify-content:center;overflow:hidden;border-radius:10px}.chrome-top,.chrome-bottom{position:absolute;left:0;right:0;z-index:4;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.6rem;padding:.65rem 1rem;transition:opacity .18s ease,transform .18s ease}.chrome-top{top:0;background:linear-gradient(180deg,rgba(9,9,11,.94) 0%,rgba(9,9,11,.68) 72%,transparent 100%)}.chrome-bottom{bottom:0;background:linear-gradient(0deg,rgba(9,9,11,.94) 0%,rgba(9,9,11,.72) 72%,transparent 100%)}.hud-hidden .chrome-top,.hud-hidden .chrome-bottom{opacity:0;pointer-events:none}.hud-hidden .chrome-top{transform:translateY(-8px)}.hud-hidden .chrome-bottom{transform:translateY(8px)}.title-group{display:flex;align-items:center;gap:.55rem;min-width:0;flex:1 1 220px}.title-stack{display:flex;flex-direction:column;min-width:0}.series-title{font-size:.9rem;font-weight:700;color:#fafafa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chapter-title{font-size:.76rem;color:#a1a1aa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bar-group{display:flex;align-items:center;flex-wrap:wrap;gap:.38rem}.stage{position:relative;flex:1 1 auto;display:flex;align-items:center;justify-content:center;padding:3.4rem 1.25rem 3.8rem;min-height:min(78vh,780px);outline:none;user-select:none}.stage:focus-visible{box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)}.pages{display:grid;gap:.75rem;align-items:center;justify-items:center;width:100%;grid-template-columns:${mode === 'spread' ? 'repeat(auto-fit,minmax(280px,1fr))' : '1fr'}}.sheet{display:flex;align-items:center;justify-content:center;width:100%}.sheet-img{${imgFitCss};border-radius:4px;display:block;box-shadow:0 16px 48px rgba(0,0,0,.65)}.sheet-text{max-width:72ch;padding:2rem;background:#18181b;border-radius:8px;font-size:${zoom}%;line-height:1.65;color:#e4e4e7}.zone{position:absolute;top:0;bottom:0;z-index:2;background:transparent;border:0;padding:0;margin:0;cursor:pointer;display:flex;align-items:center;color:rgba(255,255,255,.35);font-size:2rem;transition:color .15s ease,background .15s ease}.zone-left{left:0;width:33%;justify-content:flex-start;padding-left:.85rem}.zone-center{left:33%;width:34%;justify-content:center}.zone-right{right:0;width:33%;justify-content:flex-end;padding-right:.85rem}.zone-left:hover,.zone-right:hover{color:#fff;background:rgba(255,255,255,.03)}.scrubber-wrap{display:flex;align-items:center;gap:.75rem;flex:1 1 260px}.scrubber{flex:1 1 auto;accent-color:#e11d48;cursor:pointer;height:5px}.meta{font-size:.78rem;color:#d4d4d8;font-variant-numeric:tabular-nums;white-space:nowrap}button[data-action],select[data-action]{padding:.38rem .68rem;border-radius:6px;border:1px solid rgba(255,255,255,.16);background:rgba(24,24,27,.9);color:#f4f4f5;cursor:pointer;font:600 .78rem/1.2 inherit}button[data-action]:hover:not(:disabled),select[data-action]:hover{background:#27272a;border-color:rgba(255,255,255,.32)}button[data-action]:disabled{opacity:.38;cursor:not-allowed}button[data-action="end-next-chapter"]{background:#e11d48;border-color:#e11d48;color:#fff}</style>` +
`<section class="reader${hudVisible ? '' : ' hud-hidden'}" aria-label="${escapeHtml(readerAria)}">` +
`<header class="chrome-top" data-reader-toolbar="true"><div class="title-group"><button type="button" data-action="back" data-focusable="true" aria-label="${lbl(READER_LABEL_KEY.BACK_ARIA)}">&larr; ${lbl(READER_LABEL_KEY.BACK_TEXT)}</button><div class="title-stack"><span class="series-title">${escapeHtml(seriesLabel)}</span>${chapterLabel ? `<span class="chapter-title">${escapeHtml(chapterLabel)}</span>` : ''}</div></div>` +
`<div class="bar-group">${chapters.length > 0 ? `<button type="button" data-action="prev-chapter" data-focusable="true" ${hasPrevChapter ? '' : 'disabled'}>${lbl(READER_LABEL_KEY.PREV_CHAPTER)}</button><select data-action="chapter" data-focusable="true" aria-label="${lbl(READER_LABEL_KEY.SELECT_CHAPTER_ARIA)}">${chapterOptions}</select><button type="button" data-action="next-chapter" data-focusable="true" ${hasNextChapter ? '' : 'disabled'}>${lbl(READER_LABEL_KEY.NEXT_CHAPTER)}</button>` : ''}<button type="button" data-action="dir" data-focusable="true" title="${lbl(READER_LABEL_KEY.TOGGLE_DIR_TITLE)}">${dir.toUpperCase()}</button><button type="button" data-action="mode" data-focusable="true" title="${lbl(READER_LABEL_KEY.TOGGLE_MODE_TITLE)}">${mode === 'spread' ? lbl(READER_LABEL_KEY.MODE_SINGLE) : lbl(READER_LABEL_KEY.MODE_SPREAD)}</button><button type="button" data-action="fit" data-focusable="true" title="${lbl(READER_LABEL_KEY.TOGGLE_FIT_TITLE)}">${lbl(READER_LABEL_KEY.FIT_PREFIX)} ${fitLabel}</button><button type="button" data-action="zoom-out" data-focusable="true" aria-label="${lbl(READER_LABEL_KEY.ZOOM_OUT_ARIA)}">-</button><button type="button" data-action="zoom-in" data-focusable="true" aria-label="${lbl(READER_LABEL_KEY.ZOOM_IN_ARIA)}">+</button><button type="button" data-action="fullscreen" data-focusable="true" aria-label="${lbl(READER_LABEL_KEY.FULLSCREEN_ARIA)}">${lbl(READER_LABEL_KEY.FULLSCREEN_TEXT)}</button></div></header>` +
`<article class="stage" tabindex="0" data-focusable="true" data-reader-stage="true" role="region" aria-label="${lbl(READER_LABEL_KEY.STAGE_ARIA)}"><div class="pages">${renderReaderPagesHtml(st.pages, pageIdx, mode, dir)}</div><button type="button" class="zone zone-left" data-zone="left" aria-label="${dir === 'rtl' ? lbl(READER_LABEL_KEY.NEXT_PAGE_ARIA) : lbl(READER_LABEL_KEY.PREV_PAGE_ARIA)}"><span aria-hidden="true">&#8249;</span></button><button type="button" class="zone zone-center" data-zone="center" aria-label="${lbl(READER_LABEL_KEY.TOGGLE_CONTROLS_ARIA)}"></button><button type="button" class="zone zone-right" data-zone="right" aria-label="${dir === 'rtl' ? lbl(READER_LABEL_KEY.PREV_PAGE_ARIA) : lbl(READER_LABEL_KEY.NEXT_PAGE_ARIA)}"><span aria-hidden="true">&#8250;</span></button></article>` +
`<footer class="chrome-bottom" data-reader-scrubber="true"><div class="scrubber-wrap"><input type="range" class="scrubber" data-action="scrubber" data-focusable="true" min="0" max="${total - 1}" value="${pageIdx}" dir="${dir}" aria-label="${lbl(READER_LABEL_KEY.PAGE_SCRUBBER_ARIA)}" /><span class="meta">${lbl(READER_LABEL_KEY.PAGE_PREFIX)} ${pageIdx + 1} / ${total} (${pct}%) &middot; ${dir.toUpperCase()}</span></div>${isLastPage && hasNextChapter ? `<button type="button" data-action="end-next-chapter" data-focusable="true">${lbl(READER_LABEL_KEY.END_NEXT_CHAPTER)} &rarr;</button>` : ''}</footer></section>`;
};
