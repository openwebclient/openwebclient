import { renderSharedLiveCountdownView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/live-countdown/:id` upcoming broadcast countdown view in Workbench. */
export const renderLiveCountdownView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'live-countdown');
  if (host) renderSharedLiveCountdownView({ host, id: ctx.params['id'] || 'live-default', title: 'Live Broadcast' });
};
