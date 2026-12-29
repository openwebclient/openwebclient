import { renderSharedPhotosView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/photos` gallery viewer in Workbench. */
export const renderPhotosView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'photos');
  if (!host) return;
  const photos = ctx.activeItems.slice(0, 4).map((item, idx) => ({
    id: `photo-${idx + 1}`,
    title: item.title,
    url: item.backdropUrl ?? item.posterUrl ?? '',
    resolution: '3840x2160',
  }));
  renderSharedPhotosView({ host, photos });
};
