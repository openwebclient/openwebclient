import { renderSharedHistoryView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/history` recently played titles view in Workbench. */
export const renderHistoryView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'history');
  if (!host) return;
  const items = ctx.activePlayingItem ? [{ ...ctx.activePlayingItem }] : [];
  renderSharedHistoryView({ host, items });
};
