import { renderSharedMigrationView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/migration` guest-to-account migration view in Workbench. */
export const renderMigrationView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'migration');
  if (host) renderSharedMigrationView(host);
};
