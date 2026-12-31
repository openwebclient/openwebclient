import { ensureSharedChildEl } from '@openwebclient/app-kit/views/dom';
import type { SbcCarousel } from '@openwebclient/ui-catalog';
import type { WorkbenchHomeRail, WorkbenchSampleItem } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

const syncCarousel = (el: SbcCarousel | null, items: ReadonlyArray<WorkbenchSampleItem>): void => {
  if (!el) return;
  el.items = [...items];
  el.hidden = items.length === 0;
};

/** Renders only non-empty backend-contract-derived carousels inside `rails`. */
export const renderContractHomeRails = (
  rails: HTMLElement,
  contractRails: ReadonlyArray<WorkbenchHomeRail>,
): void => {
  const nonEmpty = contractRails.filter((r) => r.items.length > 0);
  const keepIds = new Set(nonEmpty.map((r) => r.id));

  for (const child of Array.from(rails.children ?? [])) {
    if (child.id && !keepIds.has(child.id)) child.remove();
  }

  for (const rail of nonEmpty) {
    const el = ensureSharedChildEl<SbcCarousel>(rails, `#${rail.id}`, SBC_TAGS.CAROUSEL, (node) => {
      node.id = rail.id;
      node.setAttribute('title', rail.title);
      node.setAttribute('data-rail-kind', rail.kind);
    });
    el.setAttribute('title', rail.title);
    el.setAttribute('data-rail-kind', rail.kind);
    syncCarousel(el, rail.items);
  }
};

/** Populates the home discovery rails from the active catalog snapshot, hiding empty rails. */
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
  syncCarousel(slots.continueEl, items.filter((i) => (i.progressPct ?? 0) > 0));
  syncCarousel(slots.animeEl, items.filter((i) => i.category === 'anime').slice(0, 16));
  syncCarousel(slots.combatEl, items.filter((i) => i.category === 'combat').slice(0, 16));

  syncCarousel(slots.scifiEl, items.filter((i) => i.category === 'scifi').slice(0, 16));
  syncCarousel(slots.noirEl, items.filter((i) => i.category === 'noir').slice(0, 16));
  syncCarousel(slots.docsEl, items.filter((i) => i.category === 'documentary').slice(0, 16));
  syncCarousel(slots.musicEl, items.filter((i) => i.category === 'music' || i.category === 'sports' || i.category === 'live').slice(0, 16));
};
