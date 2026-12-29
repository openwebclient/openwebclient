import { renderSharedMusicView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/music` audio & lyrics hub view in Workbench. */
export const renderMusicView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'music');
  if (host) renderSharedMusicView({ host });
};
