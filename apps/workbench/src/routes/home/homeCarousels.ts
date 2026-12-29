import type { SbcCarousel } from '@openwebclient/ui-catalog';
import type { WorkbenchSampleItem } from '../../shared/index.ts';

/** Populates the home discovery rails from the active catalog snapshot. */
export const renderHomeCarousels = (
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
): void => {
  if (slots.continueEl) slots.continueEl.items = items.filter((i) => (i.progressPct ?? 0) > 0);
  if (slots.animeEl) slots.animeEl.items = items.filter((i) => i.category === 'anime').slice(0, 16);
  if (slots.combatEl) slots.combatEl.items = items.filter((i) => i.category === 'combat').slice(0, 16);
  if (slots.scifiEl) slots.scifiEl.items = items.filter((i) => i.category === 'scifi').slice(0, 16);

  if (slots.noirEl) slots.noirEl.items = items.filter((i) => i.category === 'noir').slice(0, 16);
  if (slots.docsEl) slots.docsEl.items = items.filter((i) => i.category === 'documentary').slice(0, 16);
  if (slots.musicEl) slots.musicEl.items = items.filter((i) => i.category === 'music' || i.category === 'sports' || i.category === 'live').slice(0, 16);
};
