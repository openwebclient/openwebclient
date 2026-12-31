import { ensureSharedChildEl } from '@openwebclient/app-kit/views/dom';
import { isRuntimeHeroPreviewAllowed } from '@openwebclient/app-kit/views/hero-gate';
import { renderSharedHomeHero } from '@openwebclient/app-kit/views/home';
import type { SbcCarousel, SbcHero } from '@openwebclient/ui-catalog';
import { renderContractHomeRails, renderHomeCarousels } from './homeCarousels.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

const HOME_CAROUSEL_SPECS: ReadonlyArray<readonly [id: string, title: string, kind: string]> = [
  ['carousel-continue', 'Continue Watching', 'continue'],
  ['carousel-anime', 'Open Anime & Classic Animation', 'rail'],
  ['carousel-combat', 'Classic Boxing & Combat Sports', 'rail'],
  ['carousel-scifi', 'Sci-Fi & Cyberpunk Cinema', 'rail'],
  ['carousel-noir', 'Classic Cinema & Film Noir', 'rail'],
  ['carousel-docs', 'Space, Science & Nature Documentaries', 'rail'],
  ['carousel-music', 'Music, Concerts & Sports Arena', 'rail'],
];

const ensureHomeCarousel = (rails: HTMLElement, id: string, title: string, kind: string): SbcCarousel =>
  ensureSharedChildEl<SbcCarousel>(rails, `#${id}`, SBC_TAGS.CAROUSEL, (el) => {
    el.id = id;
    el.setAttribute('title', title);
    el.setAttribute('data-rail-kind', kind);
  });

/** Renders the `/` Home hero banner and discovery carousels inside `ctx.viewHost`. */
export const renderHomeView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;

  const heroEl = ensureSharedChildEl<SbcHero>(host, SBC_TAGS.HERO, SBC_TAGS.HERO, (el) => {
    el.id = 'hero';
    el.setAttribute('full-bleed', '');
  });

  const heroItem = ctx.activeBackend?.heroItem ?? ctx.activeItems[0];
  const allowAutoplayPreview = isRuntimeHeroPreviewAllowed({
    clientClass: ctx.deviceContext.clientClass,
    lowMemoryMode: ctx.deviceContext.playbackProfile.lowMemoryMode,
  });

  renderSharedHomeHero(heroEl, {
    item: heroItem,
    inWatchlist: Boolean(heroItem && ctx.savedWatchlist.some((e) => e.id === heroItem.id)),
    allowAutoplayPreview,
    previewGate: {
      clientClass: ctx.deviceContext.clientClass,
      targetId: ctx.deviceContext.targetId,
      lowMemoryMode: ctx.deviceContext.playbackProfile.lowMemoryMode,
    },
    fullBleed: true,
  });

  const rails = ensureSharedChildEl(host, '.sbc-home-rails', 'div', (el) => {
    el.className = 'sbc-home-rails home-rails';
  });

  const contractRails = ctx.activeBackend?.homeRails;
  if (contractRails) {
    renderContractHomeRails(rails, contractRails);
    return;
  }

  const [continueEl, animeEl, combatEl, scifiEl, noirEl, docsEl, musicEl] = HOME_CAROUSEL_SPECS.map(
    ([id, title, kind]) => ensureHomeCarousel(rails, id, title, kind),
  );

  renderHomeCarousels(ctx.activeItems, {
    continueEl: continueEl ?? null,
    animeEl: animeEl ?? null,
    combatEl: combatEl ?? null,
    scifiEl: scifiEl ?? null,
    noirEl: noirEl ?? null,
    docsEl: docsEl ?? null,
    musicEl: musicEl ?? null,
  });
};
