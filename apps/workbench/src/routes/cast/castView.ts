import { renderSharedCastView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/cast` remote casting target picker view in Workbench. */
export const renderCastView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'cast');
  if (host) renderSharedCastView({ host, supported: true, selectedSessionId: null, sessions: [] });
};
