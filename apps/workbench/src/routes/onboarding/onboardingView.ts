import { renderSharedOnboardingView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/onboarding` first-run walkthrough splash view in Workbench. */
export const renderOnboardingView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'onboarding');
  if (host) renderSharedOnboardingView(host);
};
