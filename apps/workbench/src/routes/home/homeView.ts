import { isRuntimeHeroPreviewAllowed } from '@openwebclient/app-kit/views/hero-gate';
import { renderSharedHomeHero } from '@openwebclient/app-kit/views/home';
import { renderHomeCarousels } from './homeCarousels.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/` Home hero banner and discovery genre carousels. */
export const renderHomeView = (ctx: WorkbenchViewRenderContext): void => {
  const { els, deviceContext, activeItems, savedWatchlist } = ctx;
  if (els.heroEl) {
    const heroItem = activeItems[0];
    const allowAutoplayPreview = isRuntimeHeroPreviewAllowed({
      clientClass: deviceContext.clientClass,
      lowMemoryMode: deviceContext.playbackProfile.lowMemoryMode,
    });
    renderSharedHomeHero(els.heroEl, {
      item: heroItem,
      inWatchlist: Boolean(heroItem && savedWatchlist.some((e) => e.id === heroItem.id)),
      allowAutoplayPreview,
      previewGate: {
        clientClass: deviceContext.clientClass,
        targetId: deviceContext.targetId,
        lowMemoryMode: deviceContext.playbackProfile.lowMemoryMode,
      },
      fullBleed: true,
    });
  }
  renderHomeCarousels(activeItems, els);
};
