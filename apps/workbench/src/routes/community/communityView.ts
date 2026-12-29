import { renderSharedCommunityView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/community/:id` trailer preview and comments view in Workbench. */
export const renderCommunityView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'community');
  if (!host) return;
  const item = ctx.activeItems[0];
  renderSharedCommunityView({
    host,
    itemId: ctx.params['id'] || item?.id || 'item-1',
    title: item?.title || 'Featured',
    ...(item?.posterUrl ? { posterUrl: item.posterUrl } : {}),
  });
};
