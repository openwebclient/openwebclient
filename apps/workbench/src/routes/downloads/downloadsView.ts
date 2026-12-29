import { renderSharedDownloadsView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/downloads` offline queue view in Workbench. */
export const renderDownloadsView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'downloads');
  if (host) renderSharedDownloadsView({ host, downloads: [] });
};
