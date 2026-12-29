import { renderSharedEndSlateView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/end-slate` post-playback up-next view in Workbench. */
export const renderEndSlateView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'end-slate');
  if (host) renderSharedEndSlateView({ host, completedItem: ctx.activePlayingItem ? { ...ctx.activePlayingItem } : null });
};
