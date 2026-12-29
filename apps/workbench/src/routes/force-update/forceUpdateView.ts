import { renderSharedForceUpdateView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/force-update` minimum client version compliance gate view in Workbench. */
export const renderForceUpdateView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'force-update');
  if (host) renderSharedForceUpdateView({ host });
};
