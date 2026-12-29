import { renderSharedSoftRegisterView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/soft-register` deferred account registration view in Workbench. */
export const renderSoftRegisterView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'soft-register');
  if (host) renderSharedSoftRegisterView(host);
};
