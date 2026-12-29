import { COMIC_SERIES_ITEMS } from '@openwebclient/backend-mock';
import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';

/** Renders the `/comics` Series Catalog Hub cards with real covers, LTR/RTL badges, and chapter CTAs. */
export const renderComicsPanel = (
  comicPickerEl: HTMLElement | null,
  _bookReaderEl?: unknown,
  activeComicId?: string,
): void => {
  if (!comicPickerEl) return;

  comicPickerEl.innerHTML = `<div class="comics-series-grid">${COMIC_SERIES_ITEMS.map((series) => {
    const dir = (series.readingDirection ?? 'ltr').toUpperCase();
    const chapters = series.chapters ?? [];
    const firstCh = chapters[0];
    const isActive = series.id === activeComicId;
    const cover = series.posterUrl ?? series.imageUrl ?? '';

    return `<article class="comic-series-card${isActive ? ' active' : ''}" data-series-id="${escapeHtml(series.id)}">
      <a class="comic-cover-link" href="/details/${escapeHtml(series.id)}" data-nav-path="/details/${escapeHtml(series.id)}" data-focusable="true">
        <img class="comic-cover-img" src="${escapeHtml(cover)}" alt="${escapeHtml(series.title)} cover" loading="eager" decoding="async" />
        <span class="comic-dir-badge">${escapeHtml(dir)}</span>
      </a>
      <div class="comic-card-body">
        <h3><a href="/details/${escapeHtml(series.id)}" data-nav-path="/details/${escapeHtml(series.id)}">${escapeHtml(series.title)}</a></h3>
        <p class="comic-meta">${chapters.length} ${chapters.length === 1 ? 'chapter' : 'chapters'} &middot; ${escapeHtml(series.license ?? 'Open')}</p>
        <p class="comic-attribution">${escapeHtml(series.attribution ?? '')}</p>
        <div class="comic-card-actions">
          <button type="button" class="filter-pill" data-nav-path="/details/${escapeHtml(series.id)}" data-focusable="true">Series Details</button>
          ${firstCh ? `<button type="button" class="filter-pill active" data-comic="${escapeHtml(firstCh.id)}" data-nav-path="/reader/${escapeHtml(firstCh.id)}" data-focusable="true">Read Ch. ${firstCh.chapterNumber ?? 1}</button>` : ''}
        </div>
      </div>
    </article>`;
  }).join('')}</div>`;
};
