import { renderSharedSessionExpiredView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/session-expired` re-authentication compliance gate view in Workbench. */
export const renderSessionExpiredView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'session-expired');
  if (host) renderSharedSessionExpiredView(host);
};
