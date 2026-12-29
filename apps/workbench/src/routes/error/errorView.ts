import { renderSharedErrorView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/error` and fallback error-recovery screen view in Workbench. */
export const renderErrorView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'error');
  if (host) renderSharedErrorView({ host, fallbackPath: ctx.route });
};
