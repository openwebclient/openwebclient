import { renderSharedWizardView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/wizard` initial server startup setup wizard view in Workbench. */
export const renderWizardView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'wizard');
  if (host) renderSharedWizardView(host);
};
