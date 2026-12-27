import {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  OPEN_COMICS_AND_MANGA_LIBRARY,
  type SbcBookReader,
  type SbcCarousel,
  type SbcGuidedTour,
  type SbcLayoutInspector,
  type SbcLiveTvGuide,
  type SbcPersonaLens,
} from '#src/index.js';
import { mountGuidedTourBar, type GuidedTourController } from '../guidedTourBar.ts';
import { mountRolePerspectiveSwitcher } from '../rolePerspectivePanel.ts';
import type { WorkbenchSampleItem } from '../sampleItems.ts';

/** Seeds `<sbc-live-tv-guide>` with verified 24/7 live IPTV channels and EPG rows. */
export function initWorkbenchLiveTv(guide: SbcLiveTvGuide | null): void {
  if (!guide) return;

  guide.channels = DEFAULT_LIVE_CHANNELS.map((c) => ({
    id: String(c.id ?? ''),
    title: String(c.title ?? 'Live IPTV'),
    streamUrl: String(c['streamUrl'] ?? ''),
    group: Array.isArray(c.genres) ? c.genres.join(' · ') : 'Live IPTV',
  }));
  guide.programs = [...DEFAULT_EPG];
}

/** Populates the home discovery rails from the active catalog snapshot. */
export function renderHomeCarousels(
  items: ReadonlyArray<WorkbenchSampleItem>,
  slots: {
    continueEl: SbcCarousel | null;
    animeEl: SbcCarousel | null;
    combatEl: SbcCarousel | null;
    scifiEl: SbcCarousel | null;
    noirEl: SbcCarousel | null;
    docsEl: SbcCarousel | null;
    musicEl: SbcCarousel | null;
  },
): void {
  if (slots.continueEl) slots.continueEl.items = items.filter((i) => (i.progressPct ?? 0) > 0);
  if (slots.animeEl) slots.animeEl.items = items.filter((i) => i.category === 'anime').slice(0, 16);
  if (slots.combatEl) slots.combatEl.items = items.filter((i) => i.category === 'combat').slice(0, 16);
  if (slots.scifiEl) slots.scifiEl.items = items.filter((i) => i.category === 'scifi').slice(0, 16);

  if (slots.noirEl) slots.noirEl.items = items.filter((i) => i.category === 'noir').slice(0, 16);
  if (slots.docsEl) slots.docsEl.items = items.filter((i) => i.category === 'documentary').slice(0, 16);
  if (slots.musicEl) slots.musicEl.items = items.filter((i) => i.category === 'music' || i.category === 'sports' || i.category === 'live').slice(0, 16);
}

let lastRenderedComicId: string | null = null;

/** Renders the selectable Comics & Manga volume pills and hydrates `<sbc-book-reader>`. */
export function renderComicsPanel(
  comicPickerEl: HTMLElement | null,
  bookReaderEl: SbcBookReader | null,
  activeComicId: string,
): void {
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
}

/** Wires the cold-start Guided Tour bar and Role Perspective panel in the workbench. */
export function initWorkbenchTourAndRole(opts: {
  guidedTourEl: SbcGuidedTour | null;
  rolePanelEl: SbcPersonaLens | null;
  layoutInspectorEl: SbcLayoutInspector | null;
  onPlayFirstItem: () => void;
}): GuidedTourController {
  const guidedTour = mountGuidedTourBar(opts.guidedTourEl, {
    storage: typeof window !== 'undefined' ? window.sessionStorage : null,
    onStepAction: (id) => {
      if (id === 'player') opts.onPlayFirstItem();
      else if (id === 'layout' && opts.layoutInspectorEl) opts.layoutInspectorEl.open = true;
      else if (id === 'role' && opts.rolePanelEl) {
        opts.rolePanelEl.expanded = true;
        opts.rolePanelEl.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        opts.rolePanelEl.focus?.();
      }
    },
  });
  mountRolePerspectiveSwitcher(opts.rolePanelEl, { onSelectRole: () => { guidedTour.completeStep('role'); } });
  return guidedTour;
}
