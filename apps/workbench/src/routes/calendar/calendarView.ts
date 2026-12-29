import { renderSharedCalendarView } from '@openwebclient/app-kit/views';
import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders the `/calendar` release schedule view in Workbench. */
export const renderCalendarView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'calendar');
  if (host) renderSharedCalendarView({ host });
};
