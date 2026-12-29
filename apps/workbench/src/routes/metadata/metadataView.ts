import { renderSharedMetadataView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/metadata/:id` item metadata editor view in Workbench. */
export const renderMetadataView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'metadata');
  if (!host) return;
  const item = ctx.activeItems[0];
  renderSharedMetadataView({
    host,
    id: ctx.params['id'] || item?.id || 'item-1',
    title: item?.title || 'Untitled',
    ...(item?.synopsis ? { overview: item.synopsis } : {}),
    ...(item?.rating ? { rating: item.rating } : {}),
  });
};
