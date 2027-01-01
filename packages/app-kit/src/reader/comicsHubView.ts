import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { READER_DEFAULTS } from './readerDefaults.ts';
import type { SharedComicsHubOptions, SharedComicsViewContext } from './types.ts';

/** Renders the `/comics` Series Catalog Hub cards into `comicPickerEl`. */
export const renderSharedComicsHub = (
  comicPickerEl: { innerHTML: string } | null,
  options: SharedComicsHubOptions,
): void => {
  if (!comicPickerEl) return;

  const detailsPrefix = options.detailsPathPrefix ?? READER_DEFAULTS.detailsPathPrefix;
  const readerPrefix = options.readerPathPrefix ?? READER_DEFAULTS.readerPathPrefix;

  comicPickerEl.innerHTML = `<div class="comics-series-grid">${options.seriesItems.map((series) => {
    const dir = (series.readingDirection ?? READER_DEFAULTS.readingDirection).toUpperCase();
    const chapters = series.chapters ?? [];
    const firstCh = chapters[0];
    const isActive = series.id === options.activeComicId;

    const cover = series.posterUrl ?? series.imageUrl ?? '';
    const detailsPath = `${detailsPrefix}${encodeURIComponent(series.id)}`;
    const readerPath = firstCh ? `${readerPrefix}${encodeURIComponent(firstCh.id)}` : '';

    return `<article class="comic-series-card${isActive ? ' active' : ''}" data-series-id="${escapeHtml(series.id)}">
      <a class="comic-cover-link" href="${escapeHtml(detailsPath)}" data-nav-path="${escapeHtml(detailsPath)}" data-focusable="true">
        <img class="comic-cover-img" src="${escapeHtml(cover)}" alt="${escapeHtml(series.title)} cover" loading="eager" decoding="async" />
        <span class="comic-dir-badge">${escapeHtml(dir)}</span>
      </a>
      <div class="comic-card-body">
        <h3><a href="${escapeHtml(detailsPath)}" data-nav-path="${escapeHtml(detailsPath)}">${escapeHtml(series.title)}</a></h3>
        <p class="comic-meta">${chapters.length} ${chapters.length === 1 ? 'chapter' : 'chapters'} &middot; ${escapeHtml(series.license ?? 'Open')}</p>
        <p class="comic-attribution">${escapeHtml(series.attribution ?? '')}</p>
        <div class="comic-card-actions">
          <button type="button" class="filter-pill" data-nav-path="${escapeHtml(detailsPath)}" data-focusable="true">Series Details</button>
          ${firstCh ? `<button type="button" class="filter-pill active" data-comic="${escapeHtml(firstCh.id)}" data-nav-path="${escapeHtml(readerPath)}" data-focusable="true">Read Ch. ${firstCh.chapterNumber ?? 1}</button>` : ''}
        </div>
      </div>
    </article>`;
  }).join('')}</div>`;
};

/** Renders the shared `/comics` view surface from a `SharedComicsViewContext`. */
export const renderSharedComicsView = (ctx: SharedComicsViewContext): void => {
  renderSharedComicsHub(ctx.comicPickerEl, {
    seriesItems: ctx.seriesItems,
    ...(ctx.activeComicId !== undefined ? { activeComicId: ctx.activeComicId } : {}),
    ...(ctx.detailsPathPrefix !== undefined ? { detailsPathPrefix: ctx.detailsPathPrefix } : {}),
    ...(ctx.readerPathPrefix !== undefined ? { readerPathPrefix: ctx.readerPathPrefix } : {}),
  });
};
