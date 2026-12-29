import { renderSharedPlansView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/plans` subscription plans view in Workbench. */
export const renderPlansView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'plans');
  if (host) renderSharedPlansView({ host, billingProvider: 'web' });
};
