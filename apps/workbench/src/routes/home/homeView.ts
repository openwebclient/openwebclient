import { renderHomeCarousels } from './homeCarousels.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/` Home hero banner and discovery genre carousels. */
export const renderHomeView = (ctx: WorkbenchViewRenderContext): void => {
  const { els, deviceContext, activeItems, savedWatchlist } = ctx;
  if (els.heroEl) {
    const heroItem = activeItems[0];
    els.heroEl.previewGate = {
      clientClass: deviceContext.clientClass,
      targetId: deviceContext.targetId,
      lowMemoryMode: deviceContext.playbackProfile.lowMemoryMode,
    };
    els.heroEl.inWatchlist = Boolean(heroItem && savedWatchlist.some((e) => e.id === heroItem.id));
    els.heroEl.item = heroItem;
  }
  renderHomeCarousels(activeItems, els);
};
