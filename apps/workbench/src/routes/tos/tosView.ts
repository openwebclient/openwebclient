import { renderSharedTosView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/tos` terms-of-service compliance gate view in Workbench. */
export const renderTosView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'tos');
  if (host) renderSharedTosView({ host });
};
