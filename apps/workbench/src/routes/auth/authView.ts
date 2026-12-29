import { renderSharedAuthView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/auth` sign-in view in Workbench. */
export const renderAuthView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'auth');
  if (host) renderSharedAuthView({ host, mode: 'quick-connect' });
};
