import { renderSharedServersView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/servers` multi-server connection switcher view in Workbench. */
export const renderServersView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'servers');
  if (!host) return;
  renderSharedServersView({
    host,
    servers: [{ id: ctx.activeBackend?.backendId ?? 'local', name: 'Primary Server', url: 'http://localhost:8096', flavor: 'jellyfin' }],
    renderServerSwitcher: ctx.renderServerSwitcher ?? null,
  });
};
