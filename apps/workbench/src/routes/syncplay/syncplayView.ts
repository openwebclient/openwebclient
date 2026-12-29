import { renderSharedSyncplayView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/syncplay` group watch party panel view in Workbench. */
export const renderSyncplayView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'syncplay');
  if (host) renderSharedSyncplayView({ host, syncState: { connected: false, roomId: null, participants: [] } });
};
