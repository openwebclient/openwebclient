import { OPEN_COMICS_AND_MANGA_LIBRARY } from '@openwebclient/backend-mock';
import type { SbcBookReader } from '@openwebclient/ui-reader';

let lastRenderedComicId: string | null = null;

/** Renders the selectable Comics & Manga volume pills and hydrates `<sbc-book-reader>`. */
export const renderComicsPanel = (
  comicPickerEl: HTMLElement | null,
  bookReaderEl: SbcBookReader | null,
  activeComicId: string,
): void => {
  const activeVol =
    OPEN_COMICS_AND_MANGA_LIBRARY.find((v) => v.id === activeComicId) ?? OPEN_COMICS_AND_MANGA_LIBRARY[0];

  if (comicPickerEl) {
    comicPickerEl.innerHTML = OPEN_COMICS_AND_MANGA_LIBRARY.map(
      (v) =>
        `<button type="button" class="filter-pill${v.id === activeVol?.id ? ' active' : ''}" aria-pressed="${v.id === activeVol?.id ? 'true' : 'false'}" data-comic="${v.id}" data-focusable="true">${v.kind} · ${v.title.split('—')[0]?.trim()} (${v.pages.length}p)</button>`,
    ).join('');
  }

  if (bookReaderEl && activeVol && lastRenderedComicId !== activeVol.id) {
    lastRenderedComicId = activeVol.id;
    bookReaderEl.bookState = {
      title: activeVol.title,
      format: activeVol.format,
      readingDirection: activeVol.readingDirection,
      pages: activeVol.pages,
      currentPage: 0,
    };
  }
};
