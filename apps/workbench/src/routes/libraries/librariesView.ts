import { renderSharedLibrariesView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/libraries` index view in Workbench. */
export const renderLibrariesView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'libraries');
  if (!host) return;
  const items = ctx.activeItems.slice(0, 6).map((item) => ({
    id: item.id,
    title: item.title,
    kind: (item.kind ?? 'MOVIE').toUpperCase(),
    rating: 'LIB',
    ...(item.posterUrl ? { posterUrl: item.posterUrl, backdropUrl: item.backdropUrl ?? item.posterUrl } : {}),
  }));
  renderSharedLibrariesView({ host, items });
};
