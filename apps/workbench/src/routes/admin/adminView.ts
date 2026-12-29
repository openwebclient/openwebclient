import { renderSharedAdminView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/admin` server administration console view in Workbench. */
export const renderAdminView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'admin');
  if (host) renderSharedAdminView({ host, serverName: ctx.activeBackend?.backendId ?? 'OpenClient Server' });
};
