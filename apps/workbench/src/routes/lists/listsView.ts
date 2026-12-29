import { renderSharedListsView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/lists` custom media lists view in Workbench. */
export const renderListsView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'lists');
  if (host) renderSharedListsView({ host });
};
